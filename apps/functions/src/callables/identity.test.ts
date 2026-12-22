import { describe, expect, it } from "vitest";
import { applicationPath, userRolesPath, userStatusPath } from "@milesstill/firebase/paths";
import { asUser, expectCode, seedAccount, testEnv } from "../lib/testing";
import { decideApplication, setRoles, setStatus, submitApplication } from "./identity";

const application = (uid: string) => ({ uid, reason: "I have run marathons for ten years." });

describe("submitApplication", () => {
  it("refuses a caller who is not signed in", async () => {
    const env = testEnv();
    await expectCode(submitApplication.handle(asUser(null, application("x")), env.deps), "unauthenticated");
  });

  it("refuses a suspended account", async () => {
    const env = testEnv();
    seedAccount(env, "u1", { status: "suspended" });
    await expectCode(submitApplication.handle(asUser("u1", application("u1")), env.deps), "permission-denied");
    expect(env.db.value(applicationPath("u1"))).toBeNull();
  });

  it("writes a pending application with the name and email from Auth, and sets the status and claims to pending", async () => {
    const env = testEnv();
    seedAccount(env, "u1", { displayName: "Dana Lee", email: "dana@example.com" });
    const result = await submitApplication.handle(asUser("u1", application("u1")), env.deps);

    expect(result).toEqual({ status: "pending", createdAt: env.now() });
    expect(env.db.value(applicationPath("u1"))).toMatchObject({
      uid: "u1",
      displayName: "Dana Lee",
      email: "dana@example.com",
      status: "pending",
      reason: "I have run marathons for ten years.",
    });
    expect(env.db.value(userStatusPath("u1"))).toBe("pending");
    expect(env.auth.claims.get("u1")).toEqual({ roles: {}, status: "pending" });
  });

  it("keeps the status an account already has", async () => {
    const env = testEnv();
    seedAccount(env, "a1", { roles: ["athlete"], status: "active" });
    await submitApplication.handle(asUser("a1", application("a1")), env.deps);
    expect(env.db.value(userStatusPath("a1"))).toBe("active");
    expect(env.auth.claims.get("a1")).toEqual({ roles: { athlete: true }, status: "active" });
  });

  it("refuses a second application and does not overwrite the first", async () => {
    const env = testEnv();
    seedAccount(env, "u1");
    await submitApplication.handle(asUser("u1", { reason: "first reason" }), env.deps);
    await expectCode(submitApplication.handle(asUser("u1", { reason: "second reason" }), env.deps), "failed-precondition");
    expect(env.db.value(applicationPath("u1")).reason).toBe("first reason");
  });

  it("refuses an account with no email address", async () => {
    const env = testEnv();
    seedAccount(env, "u1", { email: "" });
    env.auth.users.set("u1", { uid: "u1" });
    await expectCode(submitApplication.handle(asUser("u1", application("u1")), env.deps), "failed-precondition");
  });

  it("refuses an empty reason before reading anything", async () => {
    const env = testEnv();
    seedAccount(env, "u1");
    await expectCode(submitApplication.handle(asUser("u1", { reason: "   " }), env.deps), "invalid-argument");
  });
});

describe("decideApplication", () => {
  it("refuses a coach, who is not an admin", async () => {
    const env = testEnv();
    seedAccount(env, "c1", { roles: ["coach"], status: "active" });
    seedAccount(env, "u1");
    env.db.seed(applicationPath("u1"), { uid: "u1", status: "pending" });
    await expectCode(decideApplication.handle(asUser("c1", { uid: "u1", decision: "approved" }), env.deps), "permission-denied");
  });

  it("refuses an admin whose account is not active", async () => {
    const env = testEnv();
    seedAccount(env, "adm", { roles: ["admin"], status: "pending" });
    seedAccount(env, "u1");
    env.db.seed(applicationPath("u1"), { uid: "u1", status: "pending" });
    await expectCode(decideApplication.handle(asUser("adm", { uid: "u1", decision: "approved" }), env.deps), "permission-denied");
  });

  it("approves: adds coach, keeps the other roles, activates, and sets the claims", async () => {
    const env = testEnv();
    seedAccount(env, "adm", { roles: ["admin", "athlete"], status: "active" });
    seedAccount(env, "u1", { roles: ["athlete"], status: "pending" });
    env.db.seed(applicationPath("u1"), { uid: "u1", displayName: "U", email: "u@x.co", reason: "r", status: "pending", createdAt: 1 });

    const result = await decideApplication.handle(asUser("adm", { uid: "u1", decision: "approved", note: "Welcome" }), env.deps);

    expect(result).toEqual({ status: "approved", decidedAt: env.now() });
    expect(env.db.value(applicationPath("u1"))).toMatchObject({ status: "approved", decidedBy: "adm", decidedAt: env.now(), note: "Welcome" });
    expect(env.db.value(userRolesPath("u1"))).toEqual(["athlete", "coach"]);
    expect(env.db.value(userStatusPath("u1"))).toBe("active");
    expect(env.auth.claims.get("u1")).toEqual({ roles: { athlete: true, coach: true }, status: "active" });
  });

  it("rejects: the applicant stays active with no coach role (A8)", async () => {
    const env = testEnv();
    seedAccount(env, "adm", { roles: ["admin"], status: "active" });
    seedAccount(env, "u1", { status: "pending" });
    env.db.seed(applicationPath("u1"), { uid: "u1", status: "pending" });

    const result = await decideApplication.handle(asUser("adm", { uid: "u1", decision: "rejected" }), env.deps);

    expect(result.status).toBe("rejected");
    expect(env.db.value(applicationPath("u1")).status).toBe("rejected");
    expect(env.db.value(userStatusPath("u1"))).toBe("active");
    expect(env.db.value(userRolesPath("u1"))).toBeNull();
    expect(env.auth.claims.get("u1")).toEqual({ roles: {}, status: "active" });
  });

  it("refuses a decision on an application that is already decided", async () => {
    const env = testEnv();
    seedAccount(env, "adm", { roles: ["admin"], status: "active" });
    seedAccount(env, "u1", { status: "pending" });
    env.db.seed(applicationPath("u1"), { uid: "u1", status: "pending" });
    await decideApplication.handle(asUser("adm", { uid: "u1", decision: "approved" }), env.deps);
    await expectCode(decideApplication.handle(asUser("adm", { uid: "u1", decision: "rejected" }), env.deps), "failed-precondition");
    expect(env.db.value(applicationPath("u1")).status).toBe("approved");
  });

  it("returns not-found when there is no application", async () => {
    const env = testEnv();
    seedAccount(env, "adm", { roles: ["admin"], status: "active" });
    await expectCode(decideApplication.handle(asUser("adm", { uid: "nobody", decision: "approved" }), env.deps), "not-found");
  });

  it("refuses to approve a suspended account", async () => {
    const env = testEnv();
    seedAccount(env, "adm", { roles: ["admin"], status: "active" });
    seedAccount(env, "u1", { status: "suspended" });
    env.db.seed(applicationPath("u1"), { uid: "u1", status: "pending" });
    await expectCode(decideApplication.handle(asUser("adm", { uid: "u1", decision: "approved" }), env.deps), "failed-precondition");
    expect(env.db.value(applicationPath("u1")).status).toBe("pending");
  });
});

describe("setRoles", () => {
  it("refuses a non-admin", async () => {
    const env = testEnv();
    seedAccount(env, "c1", { roles: ["coach"], status: "active" });
    seedAccount(env, "u1", { roles: ["athlete"], status: "active" });
    await expectCode(setRoles.handle(asUser("c1", { uid: "u1", roles: ["athlete"] }), env.deps), "permission-denied");
  });

  it("refuses an unknown role", async () => {
    const env = testEnv();
    seedAccount(env, "adm", { roles: ["admin"], status: "active" });
    seedAccount(env, "u1", { status: "active" });
    await expectCode(setRoles.handle(asUser("adm", { uid: "u1", roles: ["superuser"] }), env.deps), "invalid-argument");
  });

  it("replaces the roles, mirrors them, and sets the claims", async () => {
    const env = testEnv();
    seedAccount(env, "adm", { roles: ["admin"], status: "active" });
    seedAccount(env, "u1", { roles: ["athlete"], status: "active" });
    const result = await setRoles.handle(asUser("adm", { uid: "u1", roles: ["coach", "athlete", "coach"] }), env.deps);
    expect(result).toEqual({ roles: ["coach", "athlete"] });
    expect(env.db.value(userRolesPath("u1"))).toEqual(["coach", "athlete"]);
    expect(env.auth.claims.get("u1")).toEqual({ roles: { coach: true, athlete: true }, status: "active" });
  });

  it("refuses to remove admin from the last active admin", async () => {
    const env = testEnv();
    seedAccount(env, "adm", { roles: ["admin", "coach"], status: "active" });
    await expectCode(setRoles.handle(asUser("adm", { uid: "adm", roles: ["coach"] }), env.deps), "failed-precondition");
    expect(env.db.value(userRolesPath("adm"))).toEqual(["admin", "coach"]);
  });

  it("allows removing admin when another active admin remains", async () => {
    const env = testEnv();
    seedAccount(env, "adm", { roles: ["admin"], status: "active" });
    seedAccount(env, "adm2", { roles: ["admin"], status: "active" });
    await setRoles.handle(asUser("adm", { uid: "adm", roles: [] }), env.deps);
    expect(env.auth.claims.get("adm")).toEqual({ roles: {}, status: "active" });
  });

  it("does not count a suspended admin as one that remains", async () => {
    const env = testEnv();
    seedAccount(env, "adm", { roles: ["admin"], status: "active" });
    seedAccount(env, "old", { roles: ["admin"], status: "suspended" });
    await expectCode(setRoles.handle(asUser("adm", { uid: "adm", roles: [] }), env.deps), "failed-precondition");
  });

  it("returns not-found for an account that does not exist", async () => {
    const env = testEnv();
    seedAccount(env, "adm", { roles: ["admin"], status: "active" });
    await expectCode(setRoles.handle(asUser("adm", { uid: "ghost", roles: ["coach"] }), env.deps), "not-found");
  });
});

describe("setStatus", () => {
  it("suspends: sets the status, the claim, and revokes the refresh tokens", async () => {
    const env = testEnv();
    seedAccount(env, "adm", { roles: ["admin"], status: "active" });
    seedAccount(env, "u1", { roles: ["athlete"], status: "active" });
    const result = await setStatus.handle(asUser("adm", { uid: "u1", status: "suspended" }), env.deps);
    expect(result).toEqual({ status: "suspended" });
    expect(env.db.value(userStatusPath("u1"))).toBe("suspended");
    expect(env.auth.claims.get("u1")).toEqual({ roles: { athlete: true }, status: "suspended" });
    expect(env.auth.revoked).toEqual(["u1"]);
  });

  it("restores a suspended account without revoking anything", async () => {
    const env = testEnv();
    seedAccount(env, "adm", { roles: ["admin"], status: "active" });
    seedAccount(env, "u1", { roles: ["athlete"], status: "suspended" });
    await setStatus.handle(asUser("adm", { uid: "u1", status: "active" }), env.deps);
    expect(env.auth.claims.get("u1")).toEqual({ roles: { athlete: true }, status: "active" });
    expect(env.auth.revoked).toEqual([]);
  });

  it("refuses to change a pending account, which is decided through its application", async () => {
    const env = testEnv();
    seedAccount(env, "adm", { roles: ["admin"], status: "active" });
    seedAccount(env, "u1", { status: "pending" });
    await expectCode(setStatus.handle(asUser("adm", { uid: "u1", status: "active" }), env.deps), "failed-precondition");
  });

  it("refuses a status the account already has", async () => {
    const env = testEnv();
    seedAccount(env, "adm", { roles: ["admin"], status: "active" });
    seedAccount(env, "u1", { status: "active" });
    await expectCode(setStatus.handle(asUser("adm", { uid: "u1", status: "active" }), env.deps), "failed-precondition");
  });

  it("lets an admin suspend their own account while another active admin remains", async () => {
    const env = testEnv();
    seedAccount(env, "adm", { roles: ["admin"], status: "active" });
    seedAccount(env, "adm2", { roles: ["admin"], status: "active" });
    await expect(setStatus.handle(asUser("adm", { uid: "adm", status: "suspended" }), env.deps)).resolves.toEqual({ status: "suspended" });
    expect(env.auth.revoked).toEqual(["adm"]);
  });

  it("refuses to suspend the last active admin, which is the caller's own account", async () => {
    const env = testEnv();
    seedAccount(env, "adm", { roles: ["admin"], status: "active" });
    await expectCode(setStatus.handle(asUser("adm", { uid: "adm", status: "suspended" }), env.deps), "failed-precondition");
    expect(env.db.value(userStatusPath("adm"))).toBe("active");
    expect(env.auth.revoked).toEqual([]);
  });

  it("refuses a change while another admin change holds the lock, and writes nothing", async () => {
    const env = testEnv();
    seedAccount(env, "adm", { roles: ["admin"], status: "active" });
    seedAccount(env, "u1", { roles: ["athlete"], status: "active" });
    env.db.seed("private/adminLock", { holder: "someone", at: env.now() });
    await expectCode(setRoles.handle(asUser("adm", { uid: "u1", roles: ["coach"] }), env.deps), "failed-precondition");
    expect(env.db.value(userRolesPath("u1"))).toEqual(["athlete"]);
  });

  it("releases the lock after a change, and after a refusal", async () => {
    const env = testEnv();
    seedAccount(env, "adm", { roles: ["admin"], status: "active" });
    seedAccount(env, "u1", { roles: ["athlete"], status: "active" });
    await setRoles.handle(asUser("adm", { uid: "u1", roles: ["coach"] }), env.deps);
    expect(env.db.value("private/adminLock")).toBeNull();
    await expectCode(setRoles.handle(asUser("adm", { uid: "adm", roles: [] }), env.deps), "failed-precondition");
    expect(env.db.value("private/adminLock")).toBeNull();
  });

  it("refuses a suspended caller", async () => {
    const env = testEnv();
    seedAccount(env, "adm", { roles: ["admin"], status: "suspended" });
    seedAccount(env, "u1", { status: "active" });
    await expectCode(setStatus.handle(asUser("adm", { uid: "u1", status: "suspended" }), env.deps), "permission-denied");
  });
});
