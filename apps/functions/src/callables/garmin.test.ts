import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { garminStatusPath, privateGarminPath } from "@milesstill/firebase/paths";
import { openGarminKey, parseDataKey, sealGarminKey } from "../lib/garminCrypto";
import { asUser, expectCode, seedAccount, testEnv, type TestEnv } from "../lib/testing";
import { GARMIN_OWNER_ONLY_MESSAGE } from "../lib/garminAccess";
import { connectGarmin, disconnectGarmin } from "./garmin";
import { randomBytes } from "node:crypto";

const PERSONAL_KEY = "garmin-personal-key-AbC123-do-not-log";

// The owner-only rule (GARMIN_ALLOWED_UIDS) is tested on its own below. These tests run as the emulator, which allows all.
beforeEach(() => {
  vi.stubEnv("FUNCTIONS_EMULATOR", "true");
  vi.stubEnv("GARMIN_ALLOWED_UIDS", "");
});

afterEach(() => {
  vi.unstubAllEnvs();
});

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

describe("connectGarmin: the key is checked with Garmin first (FR-014)", () => {
  function envWithGarmin(response: () => Response): TestEnv {
    const env = testEnv(undefined, { garminFetch: async () => response() });
    seedAccount(env, "ath", { roles: ["athlete"], status: "active" });
    return env;
  }

  it("refuses a key Garmin does not accept, and stores nothing", async () => {
    const env = envWithGarmin(() => new Response("no", { status: 401 }));
    const error = await connectGarmin.handle(asUser("ath", { apiKey: PERSONAL_KEY }), env.deps).catch((e) => e);
    expect(error.code).toBe("invalid-argument");
    expect(error.message).toBe("That key was not accepted by Garmin.");
    expect(env.db.value(privateGarminPath("ath"))).toBeNull();
    expect(env.db.value(garminStatusPath("ath"))).toBeNull();
  });

  it("gives resource-exhausted when Garmin is rate limiting", async () => {
    const env = envWithGarmin(() => new Response("slow", { status: 429 }));
    await expectCode(connectGarmin.handle(asUser("ath", { apiKey: PERSONAL_KEY }), env.deps), "resource-exhausted");
    expect(env.db.value(privateGarminPath("ath"))).toBeNull();
  });

  it("gives unavailable when Garmin is not reachable, and does not echo the key", async () => {
    const env = testEnv(undefined, {
      garminFetch: async () => {
        throw new TypeError(`fetch failed for ${PERSONAL_KEY}`);
      },
    });
    seedAccount(env, "ath", { roles: ["athlete"], status: "active" });
    const error = await connectGarmin.handle(asUser("ath", { apiKey: PERSONAL_KEY }), env.deps).catch((e) => e);
    expect(error.code).toBe("unavailable");
    expect(error.message).not.toContain("garmin-personal-key");
  });

  it("gives unavailable for a server error from Garmin", async () => {
    const env = envWithGarmin(() => new Response("boom", { status: 503 }));
    await expectCode(connectGarmin.handle(asUser("ath", { apiKey: PERSONAL_KEY }), env.deps), "unavailable");
  });
});

describe("connectGarmin: only the owner's account (PRD section 8)", () => {
  it("refuses everyone in production when GARMIN_ALLOWED_UIDS is unset", async () => {
    vi.stubEnv("FUNCTIONS_EMULATOR", "false");
    vi.stubEnv("GARMIN_ALLOWED_UIDS", "");
    const env = athleteEnv();
    const error = await connectGarmin.handle(asUser("ath", { apiKey: PERSONAL_KEY }), env.deps).catch((e) => e);
    expect(error.code).toBe("permission-denied");
    expect(error.message).toBe(GARMIN_OWNER_ONLY_MESSAGE);
    expect(env.db.value(privateGarminPath("ath"))).toBeNull();
  });

  it("allows a listed uid in production", async () => {
    vi.stubEnv("FUNCTIONS_EMULATOR", "false");
    vi.stubEnv("GARMIN_ALLOWED_UIDS", "owner-uid,ath");
    const env = athleteEnv();
    await expect(connectGarmin.handle(asUser("ath", { apiKey: PERSONAL_KEY }), env.deps)).resolves.toMatchObject({ status: { state: "connected" } });
  });

  it("refuses an athlete who is not in the list", async () => {
    vi.stubEnv("FUNCTIONS_EMULATOR", "true");
    vi.stubEnv("GARMIN_ALLOWED_UIDS", "owner-uid");
    const env = athleteEnv();
    await expectCode(connectGarmin.handle(asUser("ath", { apiKey: PERSONAL_KEY }), env.deps), "permission-denied");
    expect(env.db.value(privateGarminPath("ath"))).toBeNull();
  });
});
