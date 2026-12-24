import { describe, expect, it } from "vitest";
import { agentKeyIndexPath, agentKeyPath, agentKeysPath } from "@milesstill/firebase/paths";
import { asUser, expectCode, seedAccount, testEnv } from "../lib/testing";
import { hashSecret, parseAgentKey } from "../api/keyCrypto";
import { createAgentKey, listAgentKeys, revokeAgentKey } from "./agentKeys";

const DAY = 24 * 60 * 60 * 1000;
const asAthlete = (env: ReturnType<typeof testEnv>) => seedAccount(env, "ath", { roles: ["athlete"], status: "active" });

describe("createAgentKey", () => {
  it("refuses a caller who is not signed in", async () => {
    const env = testEnv();
    await expectCode(createAgentKey.handle(asUser(null, { name: "A", scopes: ["plan:read"] }), env.deps), "unauthenticated");
  });

  it("refuses a suspended account, which cannot make keys", async () => {
    const env = testEnv();
    seedAccount(env, "ath", { roles: ["athlete"], status: "suspended" });
    await expectCode(createAgentKey.handle(asUser("ath", { name: "A", scopes: ["plan:read"] }), env.deps), "permission-denied");
    expect(env.db.value(agentKeysPath("ath"))).toBeNull();
  });

  it("refuses a name that is blank or longer than 60 characters, and no scopes", async () => {
    const env = testEnv();
    asAthlete(env);
    await expectCode(createAgentKey.handle(asUser("ath", { name: "   ", scopes: ["plan:read"] }), env.deps), "invalid-argument");
    await expectCode(createAgentKey.handle(asUser("ath", { name: "x".repeat(61), scopes: ["plan:read"] }), env.deps), "invalid-argument");
    await expectCode(createAgentKey.handle(asUser("ath", { name: "A", scopes: [] }), env.deps), "invalid-argument");
  });

  it("refuses a scope this app does not know", async () => {
    const env = testEnv();
    asAthlete(env);
    await expectCode(createAgentKey.handle(asUser("ath", { name: "A", scopes: ["admin:everything"] }), env.deps), "invalid-argument");
  });

  it("refuses a scope the account's roles do not allow, so a key is never wider than the person", async () => {
    const env = testEnv();
    asAthlete(env);
    await expectCode(createAgentKey.handle(asUser("ath", { name: "A", scopes: ["plan:read", "roster:read"] }), env.deps), "permission-denied");
  });

  it("refuses a lifetime that is not on the list, so a key cannot be made to last for ever", async () => {
    const env = testEnv();
    asAthlete(env);
    await expectCode(createAgentKey.handle(asUser("ath", { name: "A", scopes: ["plan:read"], lifetimeDays: 3650 }), env.deps), "invalid-argument");
  });

  it("makes a key that is shown once, stores only its hash, and indexes it by id", async () => {
    const env = testEnv();
    asAthlete(env);
    const result = await createAgentKey.handle(asUser("ath", { name: "Assistant", scopes: ["plan:read", "runs:write"] }), env.deps);

    const parsed = parseAgentKey(result.key);
    expect(parsed).not.toBeNull();
    expect(parsed?.keyId).toBe(result.keyId);
    expect(result.expiresAt).toBe(env.now() + 90 * DAY);

    const stored = env.db.value(agentKeyPath("ath", result.keyId)) as Record<string, unknown>;
    expect(stored).toMatchObject({ name: "Assistant", scopes: ["plan:read", "runs:write"], createdAt: env.now(), expiresAt: result.expiresAt });
    expect(stored.secretHash).toBe(hashSecret(parsed!.secret));
    expect(JSON.stringify(stored)).not.toContain(parsed!.secret);
    expect(env.db.value(agentKeyIndexPath(result.keyId))).toBe("ath");
  });

  it("uses the lifetime the person chose", async () => {
    const env = testEnv();
    asAthlete(env);
    const result = await createAgentKey.handle(asUser("ath", { name: "Short", scopes: ["plan:read"], lifetimeDays: 30 }), env.deps);
    expect(result.expiresAt).toBe(env.now() + 30 * DAY);
  });

  it("refuses an eleventh live key, and lets a person make one again once they revoke a key", async () => {
    const env = testEnv();
    asAthlete(env);
    for (let i = 0; i < 10; i += 1) await createAgentKey.handle(asUser("ath", { name: `Key ${i}`, scopes: ["plan:read"] }), env.deps);
    await expectCode(createAgentKey.handle(asUser("ath", { name: "Eleventh", scopes: ["plan:read"] }), env.deps), "failed-precondition");

    const [first] = Object.keys(env.db.value(agentKeysPath("ath")) as Record<string, unknown>);
    await revokeAgentKey.handle(asUser("ath", { keyId: first }), env.deps);
    await expect(createAgentKey.handle(asUser("ath", { name: "Room again", scopes: ["plan:read"] }), env.deps)).resolves.toBeDefined();
  });
});

describe("listAgentKeys", () => {
  it("lists the caller's keys newest first, with no hash and no secret", async () => {
    const env = testEnv();
    asAthlete(env);
    const older = await createAgentKey.handle(asUser("ath", { name: "Older", scopes: ["plan:read"] }), env.deps);
    env.advance(1000);
    const newer = await createAgentKey.handle(asUser("ath", { name: "Newer", scopes: ["plan:read"] }), env.deps);

    const { keys } = await listAgentKeys.handle(asUser("ath", {}), env.deps);
    expect(keys.map((k) => k.keyId)).toEqual([newer.keyId, older.keyId]);
    expect(JSON.stringify(keys)).not.toContain("secretHash");
    expect(JSON.stringify(keys)).not.toContain(newer.key);
  });

  it("never lists another person's keys", async () => {
    const env = testEnv();
    asAthlete(env);
    seedAccount(env, "other", { roles: ["athlete"], status: "active" });
    await createAgentKey.handle(asUser("other", { name: "Theirs", scopes: ["plan:read"] }), env.deps);
    const { keys } = await listAgentKeys.handle(asUser("ath", {}), env.deps);
    expect(keys).toEqual([]);
  });
});

describe("revokeAgentKey", () => {
  it("revokes the caller's key, and keeps the key record so it can be seen as revoked", async () => {
    const env = testEnv();
    asAthlete(env);
    const made = await createAgentKey.handle(asUser("ath", { name: "A", scopes: ["plan:read"] }), env.deps);
    const result = await revokeAgentKey.handle(asUser("ath", { keyId: made.keyId }), env.deps);
    expect(result).toEqual({ revokedAt: env.now() });
    expect(env.db.value(agentKeyPath("ath", made.keyId))).toMatchObject({ revokedAt: env.now() });
  });

  it("refuses to revoke another person's key, as if it did not exist", async () => {
    const env = testEnv();
    asAthlete(env);
    seedAccount(env, "other", { roles: ["athlete"], status: "active" });
    const theirs = await createAgentKey.handle(asUser("other", { name: "Theirs", scopes: ["plan:read"] }), env.deps);
    await expectCode(revokeAgentKey.handle(asUser("ath", { keyId: theirs.keyId }), env.deps), "not-found");
    expect(env.db.value(agentKeyPath("other", theirs.keyId))).not.toHaveProperty("revokedAt");
  });

  it("refuses a key id that is not a plain id", async () => {
    const env = testEnv();
    asAthlete(env);
    await expectCode(revokeAgentKey.handle(asUser("ath", { keyId: "../other" }), env.deps), "invalid-argument");
  });
});
