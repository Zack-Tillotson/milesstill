import { describe, expect, it } from "vitest";
import { authorize, requireAuth, requireRole, requireSignedIn, type AccountRecord } from "./auth";

const request = (uid?: string) => ({ auth: uid ? { uid, token: {} } : undefined }) as never;
const accounts = (record: Partial<AccountRecord>) => async () => ({ roles: undefined, status: undefined, ...record });

describe("requireAuth", () => {
  it("returns the uid of a signed-in caller", () => {
    expect(requireAuth(request("u1"))).toBe("u1");
  });

  it("refuses a caller with no sign-in", () => {
    try {
      requireAuth(request());
      throw new Error("expected an error");
    } catch (error) {
      expect((error as { code?: string }).code).toBe("unauthenticated");
    }
  });
});

describe("requireRole", () => {
  it("allows an active coach for a coach callable", async () => {
    const caller = await requireRole(request("u1"), ["coach"], accounts({ roles: ["coach", "athlete"], status: "active" }));
    expect(caller).toEqual({ uid: "u1", roles: ["coach", "athlete"] });
  });

  it("refuses a user without the required role", async () => {
    await expect(requireRole(request("u1"), ["admin"], accounts({ roles: ["coach"], status: "active" }))).rejects.toMatchObject({
      code: "permission-denied",
    });
  });

  it("refuses a suspended account even if it holds the role", async () => {
    await expect(
      requireRole(request("u1"), ["coach"], accounts({ roles: ["coach"], status: "suspended" })),
    ).rejects.toMatchObject({
      code: "permission-denied",
    });
  });

  it("refuses an account with no status, so a role alone is not enough", async () => {
    await expect(requireRole(request("u1"), ["coach"], accounts({ roles: ["coach"] }))).rejects.toMatchObject({
      code: "permission-denied",
    });
  });

  it("ignores roles it does not know", async () => {
    await expect(
      requireRole(request("u1"), ["admin"], accounts({ roles: ["superuser"], status: "active" })),
    ).rejects.toMatchObject({
      code: "permission-denied",
    });
  });

  it("refuses a caller who is not signed in before reading anything", async () => {
    await expect(requireRole(request(), ["coach"], accounts({}))).rejects.toMatchObject({ code: "unauthenticated" });
  });
});

describe("requireSignedIn", () => {
  it("lets a new account with no status through, so it can apply", async () => {
    await expect(requireSignedIn(request("u1"), accounts({}))).resolves.toEqual({ uid: "u1", roles: [] });
  });

  it("refuses a suspended account", async () => {
    await expect(requireSignedIn(request("u1"), accounts({ status: "suspended" }))).rejects.toMatchObject({
      code: "permission-denied",
    });
  });
});

describe("authorize", () => {
  it("lets anyone through a public callable, signed in or not", async () => {
    await expect(authorize(request(), "public", accounts({}))).resolves.toEqual({ uid: undefined, roles: [] });
    await expect(authorize(request("u9"), "public", accounts({}))).resolves.toEqual({ uid: "u9", roles: [] });
  });

  it("applies the role list for role access", async () => {
    await expect(
      authorize(request("u1"), ["athlete"], accounts({ roles: ["athlete"], status: "active" })),
    ).resolves.toMatchObject({
      uid: "u1",
    });
  });
});
