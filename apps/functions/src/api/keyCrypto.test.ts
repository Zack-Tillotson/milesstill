import { describe, expect, it } from "vitest";
import { hashSecret, newAgentKey, parseAgentKey, secretMatches } from "./keyCrypto";

describe("agent keys", () => {
  it("makes a key that parses back to its id and secret, and stores only the hash of the secret", () => {
    const key = newAgentKey();
    const parsed = parseAgentKey(key.token);
    expect(parsed).not.toBeNull();
    expect(parsed?.keyId).toBe(key.keyId);
    expect(key.token).not.toContain(key.secretHash);
    expect(secretMatches(parsed!.secret, key.secretHash)).toBe(true);
  });

  it("makes a different key every time", () => {
    expect(newAgentKey().token).not.toBe(newAgentKey().token);
  });

  it("refuses a token that is not in the key format", () => {
    expect(parseAgentKey("Bearer x")).toBeNull();
    expect(parseAgentKey("msk_nounderscore")).toBeNull();
    expect(parseAgentKey("msk__secret")).toBeNull();
    expect(parseAgentKey("msk_id_has space")).toBeNull();
    expect(parseAgentKey(undefined)).toBeNull();
  });

  it("does not match a wrong secret, or a missing hash", () => {
    const key = newAgentKey();
    expect(secretMatches("not-the-secret", key.secretHash)).toBe(false);
    expect(secretMatches("anything", undefined)).toBe(false);
    expect(hashSecret("a")).toHaveLength(64);
  });
});

describe("the key id", () => {
  it("never contains an underscore, so the token always splits where it should", () => {
    for (let i = 0; i < 500; i += 1) {
      const key = newAgentKey();
      expect(key.keyId).toMatch(/^[0-9a-f]+$/);
      expect(parseAgentKey(key.token)?.keyId).toBe(key.keyId);
    }
  });
});
