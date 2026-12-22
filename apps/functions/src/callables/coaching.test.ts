import { describe, expect, it } from "vitest";
import { athleteCoachPath, clientSummaryPath, invitationPath, relationshipPath, userRolesPath, userStatusPath } from "@milesstill/firebase/paths";
import { INVITATION_LIFETIME_MS } from "@milesstill/coaching";
import { asUser, expectCode, seedAccount, testEnv, type TestEnv } from "../lib/testing";
import { acceptInvitation, createInvitation, endRelationship, getInvitationPreview, revokeInvitation } from "./coaching";

const INVITE = "6f1c2a3e-1111-4444-8888-aaaaaaaaaaaa";

/** A coach with an active coach role and a profile name. */
function coachEnv(): TestEnv {
  const env = testEnv();
  seedAccount(env, "coach1", { roles: ["coach", "athlete"], status: "active", displayName: "Sam Rivera" });
  return env;
}

async function invite(env: TestEnv, coach = "coach1", label?: string): Promise<{ invitationId: string; expiresAt: number }> {
  return createInvitation.handle(asUser(coach, label === undefined ? {} : { athleteLabel: label }), env.deps);
}

describe("createInvitation", () => {
  it("refuses a caller who is not a coach", async () => {
    const env = coachEnv();
    seedAccount(env, "ath", { roles: ["athlete"], status: "active" });
    await expectCode(invite(env, "ath"), "permission-denied");
  });

  it("refuses a coach whose account is not active", async () => {
    const env = testEnv();
    seedAccount(env, "coach1", { roles: ["coach"], status: "pending" });
    await expectCode(invite(env), "permission-denied");
  });

  it("creates a pending invitation valid for one day, with the coach's name", async () => {
    const env = coachEnv();
    const result = await invite(env, "coach1", "  Jo Park ");
    expect(result.invitationId).toMatch(/^[0-9a-f-]{36}$/);
    expect(result.expiresAt).toBe(env.now() + INVITATION_LIFETIME_MS);
    expect(env.db.value(invitationPath(result.invitationId))).toEqual({
      id: result.invitationId,
      coachId: "coach1",
      coachDisplayName: "Sam Rivera",
      athleteLabel: "Jo Park",
      status: "pending",
      createdAt: env.now(),
      expiresAt: result.expiresAt,
    });
  });

  it("omits the label when none is given, and falls back to the Auth name when there is no profile", async () => {
    const env = testEnv();
    seedAccount(env, "coach1", { roles: ["coach"], status: "active", displayName: "Auth Name", profile: false });
    const result = await invite(env);
    const stored = env.db.value(invitationPath(result.invitationId));
    expect(stored.coachDisplayName).toBe("Auth Name");
    expect("athleteLabel" in stored).toBe(false);
  });

  it("refuses a label longer than 100 characters", async () => {
    const env = coachEnv();
    await expectCode(invite(env, "coach1", "x".repeat(101)), "invalid-argument");
  });
});

describe("revokeInvitation", () => {
  it("revokes a pending invitation the coach created", async () => {
    const env = coachEnv();
    const { invitationId } = await invite(env);
    await expect(revokeInvitation.handle(asUser("coach1", { invitationId }), env.deps)).resolves.toEqual({ status: "revoked" });
    expect(env.db.value(invitationPath(invitationId)).status).toBe("revoked");
  });

  it("refuses another coach's invitation", async () => {
    const env = coachEnv();
    seedAccount(env, "coach2", { roles: ["coach"], status: "active" });
    const { invitationId } = await invite(env);
    await expectCode(revokeInvitation.handle(asUser("coach2", { invitationId }), env.deps), "permission-denied");
    expect(env.db.value(invitationPath(invitationId)).status).toBe("pending");
  });

  it("refuses an invitation that is already accepted", async () => {
    const env = coachEnv();
    const { invitationId } = await invite(env);
    seedAccount(env, "ath", { roles: ["athlete"], status: "active" });
    await acceptInvitation.handle(asUser("ath", { invitationId }), env.deps);
    await expectCode(revokeInvitation.handle(asUser("coach1", { invitationId }), env.deps), "failed-precondition");
  });

  it("refuses an expired invitation, which is no longer pending", async () => {
    const env = coachEnv();
    const { invitationId } = await invite(env);
    env.advance(INVITATION_LIFETIME_MS);
    await expectCode(revokeInvitation.handle(asUser("coach1", { invitationId }), env.deps), "failed-precondition");
  });

  it("returns not-found for an unknown invitation", async () => {
    const env = coachEnv();
    await expectCode(revokeInvitation.handle(asUser("coach1", { invitationId: INVITE }), env.deps), "not-found");
  });
});

describe("getInvitationPreview", () => {
  it("is public and returns only the four preview fields, with the derived status", async () => {
    const env = coachEnv();
    const { invitationId, expiresAt } = await invite(env, "coach1", "Jo");
    const preview = await getInvitationPreview.handle(asUser(null, { invitationId }), env.deps);
    expect(preview).toEqual({ coachDisplayName: "Sam Rivera", athleteLabel: "Jo", status: "pending", expiresAt });
    expect(Object.keys(preview).sort()).toEqual(["athleteLabel", "coachDisplayName", "expiresAt", "status"]);
  });

  it("reports expired once the expiry has passed, although the stored status is still pending", async () => {
    const env = coachEnv();
    const { invitationId } = await invite(env);
    env.advance(INVITATION_LIFETIME_MS + 1);
    const preview = await getInvitationPreview.handle(asUser(null, { invitationId }), env.deps);
    expect(preview.status).toBe("expired");
    expect(env.db.value(invitationPath(invitationId)).status).toBe("pending");
  });

  it("returns not-found for an unknown id", async () => {
    const env = coachEnv();
    await expectCode(getInvitationPreview.handle(asUser(null, { invitationId: INVITE }), env.deps), "not-found");
  });

  it("refuses a malformed id", async () => {
    const env = coachEnv();
    await expectCode(getInvitationPreview.handle(asUser(null, { invitationId: "not-a-uuid" }), env.deps), "invalid-argument");
  });
});

describe("acceptInvitation", () => {
  it("refuses a caller who is not signed in", async () => {
    const env = coachEnv();
    const { invitationId } = await invite(env);
    await expectCode(acceptInvitation.handle(asUser(null, { invitationId }), env.deps), "unauthenticated");
  });

  it("refuses a suspended account", async () => {
    const env = coachEnv();
    const { invitationId } = await invite(env);
    seedAccount(env, "ath", { status: "suspended" });
    await expectCode(acceptInvitation.handle(asUser("ath", { invitationId }), env.deps), "permission-denied");
  });

  it("creates the relationship, marks the invitation accepted, and adds the athlete role", async () => {
    const env = coachEnv();
    const { invitationId } = await invite(env);
    seedAccount(env, "ath", { displayName: "Alex Chen" });

    const result = await acceptInvitation.handle(asUser("ath", { invitationId }), env.deps);

    expect(result).toEqual({ coachId: "coach1", coachDisplayName: "Sam Rivera", startedAt: env.now() });
    expect(env.db.value(relationshipPath("coach1", "ath"))).toEqual({
      coachId: "coach1",
      athleteId: "ath",
      athleteDisplayName: "Alex Chen",
      status: "active",
      startedAt: env.now(),
    });
    expect(env.db.value(athleteCoachPath("ath"))).toBe("coach1");
    expect(env.db.value(invitationPath(invitationId))).toMatchObject({ status: "accepted", acceptedBy: "ath", acceptedAt: env.now() });
    expect(env.db.value(userRolesPath("ath"))).toEqual(["athlete"]);
    // A new account with no status becomes active when it becomes an athlete.
    expect(env.db.value(userStatusPath("ath"))).toBe("active");
    expect(env.auth.claims.get("ath")).toEqual({ roles: { athlete: true }, status: "active" });
  });

  it("keeps a pending coach applicant pending when they accept as an athlete", async () => {
    const env = coachEnv();
    const { invitationId } = await invite(env);
    seedAccount(env, "app", { roles: ["athlete"], status: "pending" });
    await acceptInvitation.handle(asUser("app", { invitationId }), env.deps);
    expect(env.db.value(userStatusPath("app"))).toBe("pending");
    expect(env.auth.claims.get("app")).toEqual({ roles: { athlete: true }, status: "pending" });
  });

  it("refuses an expired invitation", async () => {
    const env = coachEnv();
    const { invitationId } = await invite(env);
    env.advance(INVITATION_LIFETIME_MS);
    seedAccount(env, "ath");
    await expectCode(acceptInvitation.handle(asUser("ath", { invitationId }), env.deps), "failed-precondition");
    expect(env.db.value(athleteCoachPath("ath"))).toBeNull();
  });

  it("refuses a revoked invitation", async () => {
    const env = coachEnv();
    const { invitationId } = await invite(env);
    await revokeInvitation.handle(asUser("coach1", { invitationId }), env.deps);
    seedAccount(env, "ath");
    await expectCode(acceptInvitation.handle(asUser("ath", { invitationId }), env.deps), "failed-precondition");
  });

  it("refuses an invitation that has already been used, by a second athlete", async () => {
    const env = coachEnv();
    const { invitationId } = await invite(env);
    seedAccount(env, "ath1");
    seedAccount(env, "ath2");
    await acceptInvitation.handle(asUser("ath1", { invitationId }), env.deps);
    await expectCode(acceptInvitation.handle(asUser("ath2", { invitationId }), env.deps), "failed-precondition");
    expect(env.db.value(invitationPath(invitationId)).acceptedBy).toBe("ath1");
    expect(env.db.value(athleteCoachPath("ath2"))).toBeNull();
  });

  it("refuses an athlete who already has a coach, even through a second invitation", async () => {
    const env = coachEnv();
    seedAccount(env, "coach2", { roles: ["coach"], status: "active" });
    const first = await invite(env);
    const second = await invite(env, "coach2");
    seedAccount(env, "ath");
    await acceptInvitation.handle(asUser("ath", { invitationId: first.invitationId }), env.deps);
    await expectCode(acceptInvitation.handle(asUser("ath", { invitationId: second.invitationId }), env.deps), "failed-precondition");
    expect(env.db.value(athleteCoachPath("ath"))).toBe("coach1");
    expect(env.db.value(invitationPath(second.invitationId)).status).toBe("pending");
  });

  // An accept that failed part way can leave a coach link with no relationship behind it. That link is stale, so the
  // athlete must be able to accept again.
  it("lets an athlete accept again when the coach link left behind has no active relationship", async () => {
    const env = coachEnv();
    const { invitationId } = await invite(env);
    seedAccount(env, "ath");
    env.db.seed(athleteCoachPath("ath"), "coach1");
    const result = await acceptInvitation.handle(asUser("ath", { invitationId }), env.deps);
    expect(result.coachId).toBe("coach1");
    expect(env.db.value(athleteCoachPath("ath"))).toBe("coach1");
    expect(env.db.value(relationshipPath("coach1", "ath"))).toMatchObject({ status: "active" });
  });

  it("still refuses an athlete whose coach relationship is active", async () => {
    const env = coachEnv();
    const { invitationId } = await invite(env);
    seedAccount(env, "ath");
    env.db.seed(athleteCoachPath("ath"), "coach1");
    env.db.seed(relationshipPath("coach1", "ath"), { coachId: "coach1", athleteId: "ath", status: "active", startedAt: 1 });
    await expectCode(acceptInvitation.handle(asUser("ath", { invitationId }), env.deps), "failed-precondition");
  });

  it("refuses a coach accepting their own invitation", async () => {
    const env = coachEnv();
    const { invitationId } = await invite(env);
    await expectCode(acceptInvitation.handle(asUser("coach1", { invitationId }), env.deps), "failed-precondition");
  });

  it("returns not-found for an unknown invitation", async () => {
    const env = coachEnv();
    seedAccount(env, "ath");
    await expectCode(acceptInvitation.handle(asUser("ath", { invitationId: INVITE }), env.deps), "not-found");
  });

  it("releases its claims when the write fails, so the invitation can be accepted again", async () => {
    const env = coachEnv();
    const { invitationId } = await invite(env);
    seedAccount(env, "ath");

    // Fail the one multi-location write the accept makes, then let the next attempt through.
    let failOnce = true;
    const flaky = {
      ...env.deps,
      db: {
        ref: (path?: string) => {
          const ref = env.db.ref(path);
          if (path !== undefined) return ref;
          return Object.assign(Object.create(ref), {
            update: async (values: Record<string, unknown>) => {
              if (failOnce) {
                failOnce = false;
                throw new Error("network down");
              }
              return ref.update(values);
            },
          });
        },
      },
    };
    await expect(acceptInvitation.handle(asUser("ath", { invitationId }), flaky)).rejects.toThrow("network down");
    expect(env.db.value(invitationPath(invitationId)).status).toBe("pending");
    expect(env.db.value(athleteCoachPath("ath"))).toBeNull();

    await expect(acceptInvitation.handle(asUser("ath", { invitationId }), flaky)).resolves.toMatchObject({ coachId: "coach1" });
  });
});

describe("endRelationship", () => {
  async function linked(env: TestEnv): Promise<void> {
    const { invitationId } = await invite(env);
    seedAccount(env, "ath", { displayName: "Alex Chen" });
    await acceptInvitation.handle(asUser("ath", { invitationId }), env.deps);
  }

  it("refuses an athlete, who cannot end a coaching relationship", async () => {
    const env = coachEnv();
    await linked(env);
    await expectCode(endRelationship.handle(asUser("ath", { athleteId: "ath" }), env.deps), "permission-denied");
  });

  it("refuses a coach whose athlete is not on their roster", async () => {
    const env = coachEnv();
    seedAccount(env, "coach2", { roles: ["coach"], status: "active" });
    await linked(env);
    await expectCode(endRelationship.handle(asUser("coach2", { athleteId: "ath" }), env.deps), "permission-denied");
  });

  it("ends the relationship, records when, and removes the coach link", async () => {
    const env = coachEnv();
    await linked(env);
    env.advance(1000);
    const result = await endRelationship.handle(asUser("coach1", { athleteId: "ath" }), env.deps);
    expect(result).toEqual({ status: "ended", endedAt: env.now() });
    expect(env.db.value(relationshipPath("coach1", "ath"))).toMatchObject({ status: "ended", endedAt: env.now() });
    expect(env.db.value(athleteCoachPath("ath"))).toBeNull();
    // The coach's dashboard row for the athlete goes too.
    expect(env.db.value(clientSummaryPath("coach1", "ath"))).toBeNull();
    // The athlete keeps the role and the account.
    expect(env.db.value(userRolesPath("ath"))).toEqual(["athlete"]);
  });

  it("removes the coach's dashboard row for the athlete, even when it was already there", async () => {
    const env = coachEnv();
    await linked(env);
    env.db.seed(clientSummaryPath("coach1", "ath"), { athleteId: "ath", displayName: "Alex Chen", missedRuns7d: 0, plannedRuns7d: 0, completedRuns7d: 0, unreadMessages: 2, unreadComments: 0, updatedAt: 1 });
    await endRelationship.handle(asUser("coach1", { athleteId: "ath" }), env.deps);
    expect(env.db.value(clientSummaryPath("coach1", "ath"))).toBeNull();
    expect(env.db.value(relationshipPath("coach1", "ath"))).toMatchObject({ status: "ended" });
  });

  it("refuses to end a relationship twice", async () => {
    const env = coachEnv();
    await linked(env);
    await endRelationship.handle(asUser("coach1", { athleteId: "ath" }), env.deps);
    await expectCode(endRelationship.handle(asUser("coach1", { athleteId: "ath" }), env.deps), "failed-precondition");
  });

  it("lets the athlete accept a new invitation after the relationship ends", async () => {
    const env = coachEnv();
    seedAccount(env, "coach2", { roles: ["coach"], status: "active" });
    await linked(env);
    await endRelationship.handle(asUser("coach1", { athleteId: "ath" }), env.deps);
    const next = await invite(env, "coach2");
    await expect(acceptInvitation.handle(asUser("ath", { invitationId: next.invitationId }), env.deps)).resolves.toMatchObject({
      coachId: "coach2",
    });
    expect(env.db.value(athleteCoachPath("ath"))).toBe("coach2");
  });
});
