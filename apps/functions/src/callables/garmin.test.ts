import { describe, expect, it } from "vitest";
import { garminStatusPath, privateGarminPath } from "@milestill/firebase/paths";
import { openGarminKey, parseDataKey, sealGarminKey } from "../lib/garminCrypto";
import { asUser, expectCode, seedAccount, testEnv, type TestEnv } from "../lib/testing";
import { connectGarmin, disconnectGarmin } from "./garmin";
import { randomBytes } from "node:crypto";

const PERSONAL_KEY = "garmin-personal-key-AbC123-do-not-log";

function athleteEnv(): TestEnv {
  const env = testEnv();
  seedAccount(env, "ath", { roles: ["athlete"], status: "active" });
  return env;
}

describe("connectGarmin", () => {
  it("refuses a caller who is not signed in", async () => {
    const env = athleteEnv();
    await expectCode(connectGarmin.handle(asUser(null, { apiKey: PERSONAL_KEY }), env.deps), "unauthenticated");
  });

  it("refuses a coach, who cannot connect Garmin", async () => {
    const env = athleteEnv();
    seedAccount(env, "coach", { roles: ["coach"], status: "active" });
    await expectCode(connectGarmin.handle(asUser("coach", { apiKey: PERSONAL_KEY }), env.deps), "permission-denied");
    expect(env.db.value(privateGarminPath("coach"))).toBeNull();
  });

  it("refuses an athlete whose account is pending", async () => {
    const env = testEnv();
    seedAccount(env, "ath", { roles: ["athlete"], status: "pending" });
    await expectCode(connectGarmin.handle(asUser("ath", { apiKey: PERSONAL_KEY }), env.deps), "permission-denied");
  });

  it("refuses a key longer than 500 characters, and does not echo it", async () => {
    const env = athleteEnv();
    const longKey = "k".repeat(501);
    const error = await connectGarmin.handle(asUser("ath", { apiKey: longKey }), env.deps).catch((e) => e);
    expect(error.code).toBe("invalid-argument");
    expect(error.message).not.toContain("kkkk");
  });

  it("stores the key encrypted, sets the status to connected, and returns no key", async () => {
    const env = athleteEnv();
    const result = await connectGarmin.handle(asUser("ath", { apiKey: `  ${PERSONAL_KEY}  ` }), env.deps);

    expect(result).toEqual({ status: { athleteId: "ath", state: "connected" } });
    expect(JSON.stringify(result)).not.toContain(PERSONAL_KEY.slice(0, 12));

    const stored = env.db.value(privateGarminPath("ath"));
    expect(stored).toMatchObject({ athleteId: "ath", version: 1, kmsKeyName: "env:GARMIN_KEY_ENCRYPTION_KEY", wrappedDataKey: "" });
    // Nothing in the stored record is the plain key, and it round-trips with the data key and athlete id.
    expect(JSON.stringify(stored)).not.toContain("garmin-personal-key");
    expect(openGarminKey(stored, "ath", env.deps.garminDataKey())).toBe(PERSONAL_KEY);

    expect(env.db.value(garminStatusPath("ath"))).toEqual({ athleteId: "ath", state: "connected" });
  });

  it("reconnects: keeps when the key was first stored and the last import, and clears failures", async () => {
    const env = athleteEnv();
    await connectGarmin.handle(asUser("ath", { apiKey: "first-key" }), env.deps);
    const createdAt = env.db.value(privateGarminPath("ath")).createdAt;
    env.db.seed(garminStatusPath("ath"), { athleteId: "ath", state: "needs-reconnect", lastImportAt: 500, lastFailureAt: 600, lastFailureReason: "401" });
    env.advance(9000);

    const result = await connectGarmin.handle(asUser("ath", { apiKey: "second-key" }), env.deps);

    expect(result.status).toEqual({ athleteId: "ath", state: "connected", lastImportAt: 500 });
    const stored = env.db.value(privateGarminPath("ath"));
    expect(stored.createdAt).toBe(createdAt);
    expect(stored.updatedAt).toBe(env.now());
    expect(openGarminKey(stored, "ath", env.deps.garminDataKey())).toBe("second-key");
  });

  it("refuses without the data key configured, and says nothing about the key itself", async () => {
    const env = athleteEnv();
    const deps = { ...env.deps, garminDataKey: () => parseDataKey(undefined) };
    const error = await connectGarmin.handle(asUser("ath", { apiKey: PERSONAL_KEY }), deps).catch((e) => e);
    expect(error.code).toBe("internal");
    expect(env.db.value(privateGarminPath("ath"))).toBeNull();
  });
});

describe("disconnectGarmin", () => {
  it("refuses a caller who is not an athlete", async () => {
    const env = athleteEnv();
    seedAccount(env, "coach", { roles: ["coach"], status: "active" });
    await expectCode(disconnectGarmin.handle(asUser("coach", {}), env.deps), "permission-denied");
  });

  it("refuses input", async () => {
    const env = athleteEnv();
    await expectCode(disconnectGarmin.handle(asUser("ath", { apiKey: "x" }), env.deps), "invalid-argument");
  });

  it("deletes the stored key and sets the status to disconnected, keeping the last import", async () => {
    const env = athleteEnv();
    await connectGarmin.handle(asUser("ath", { apiKey: PERSONAL_KEY }), env.deps);
    env.db.seed(garminStatusPath("ath"), { athleteId: "ath", state: "connected", lastImportAt: 42 });

    const result = await disconnectGarmin.handle(asUser("ath", {}), env.deps);

    expect(result).toEqual({ status: { athleteId: "ath", state: "disconnected", lastImportAt: 42 } });
    expect(env.db.value(privateGarminPath("ath"))).toBeNull();
    expect(env.db.value(garminStatusPath("ath")).state).toBe("disconnected");
  });

  it("disconnects an account that was never connected", async () => {
    const env = athleteEnv();
    const result = await disconnectGarmin.handle(asUser("ath", {}), env.deps);
    expect(result.status).toEqual({ athleteId: "ath", state: "disconnected" });
  });
});

describe("garminCrypto", () => {
  const key = randomBytes(32);

  it("round-trips a key and binds it to the athlete", () => {
    const sealed = sealGarminKey("secret-1", "ath", key);
    expect(openGarminKey(sealed, "ath", key)).toBe("secret-1");
    expect(() => openGarminKey(sealed, "someone-else", key)).toThrow();
  });

  it("uses a fresh IV each time", () => {
    const a = sealGarminKey("same", "ath", key);
    const b = sealGarminKey("same", "ath", key);
    expect(a.iv).not.toBe(b.iv);
    expect(a.ciphertext).not.toBe(b.ciphertext);
  });

  it("refuses a tampered ciphertext and a wrong data key", () => {
    const sealed = sealGarminKey("secret-2", "ath", key);
    const flipped = Buffer.from(sealed.ciphertext, "base64");
    flipped[0] ^= 1;
    expect(() => openGarminKey({ ...sealed, ciphertext: flipped.toString("base64") }, "ath", key)).toThrow();
    expect(() => openGarminKey(sealed, "ath", randomBytes(32))).toThrow();
  });

  it("accepts only a base64 key of exactly 32 bytes", () => {
    expect(parseDataKey(randomBytes(32).toString("base64"))).toHaveLength(32);
    expect(() => parseDataKey(randomBytes(16).toString("base64"))).toThrow(/not configured correctly/);
    expect(() => parseDataKey(undefined)).toThrow(/not configured/);
  });
});
