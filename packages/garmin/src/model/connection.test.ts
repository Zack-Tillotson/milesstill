import { describe, expect, it } from "vitest";
import { formatDay, formatWhen, keyExpiry, parseGarminStatus, reasonOf, stateOf, KEY_EXPIRY_WARNING_DAYS } from "./connection";
import type { GarminStatus } from "./records";

const DAY = 24 * 60 * 60 * 1000;
const NOW = Date.UTC(2026, 11, 19, 7, 0);
const status = (overrides: Partial<GarminStatus> = {}): GarminStatus => ({ athleteId: "athlete-alex", state: "connected", ...overrides });

describe("stateOf", () => {
  it("treats a missing record as disconnected", () => {
    expect(stateOf(null)).toBe("disconnected");
    expect(stateOf(undefined)).toBe("disconnected");
    expect(stateOf(status({ state: "needs-reconnect" }))).toBe("needs-reconnect");
  });
});

describe("keyExpiry", () => {
  it("is none when the expiry is not known", () => {
    expect(keyExpiry(status(), NOW)).toBe("none");
    expect(keyExpiry(null, NOW)).toBe("none");
  });

  it("is ok well before the warning window, expiring inside it, and expired after the time", () => {
    expect(keyExpiry(status({ keyExpiresAt: NOW + 90 * DAY }), NOW)).toBe("ok");
    expect(keyExpiry(status({ keyExpiresAt: NOW + (KEY_EXPIRY_WARNING_DAYS - 1) * DAY }), NOW)).toBe("expiring");
    expect(keyExpiry(status({ keyExpiresAt: NOW + KEY_EXPIRY_WARNING_DAYS * DAY }), NOW)).toBe("expiring");
    expect(keyExpiry(status({ keyExpiresAt: NOW - 1 }), NOW)).toBe("expired");
    expect(keyExpiry(status({ keyExpiresAt: NOW }), NOW)).toBe("expired");
  });
});

describe("formatting", () => {
  // The day shown is the viewer's local day, so the expectation is built from the local date, not a fixed string.
  it("formats a day in en-GB with the local day number", () => {
    const t = Date.UTC(2027, 2, 20, 12);
    expect(formatDay(t)).toMatch(/^\d{1,2} [A-Z][a-z]{2} 2027$/);
    expect(formatDay(t).startsWith(`${new Date(t).getDate()} `)).toBe(true);
  });

  it("formats a day and a time", () => {
    const t = Date.UTC(2026, 11, 19, 12, 0);
    expect(formatWhen(t)).toMatch(/^\d{1,2} [A-Z][a-z]{2} 2026, \d{2}:\d{2}$/);
  });
});

describe("parseGarminStatus", () => {
  it("returns null for no record", () => {
    expect(parseGarminStatus(null)).toBeNull();
    expect(parseGarminStatus(undefined)).toBeNull();
  });

  it("keeps the known fields and drops null optional values", () => {
    expect(
      parseGarminStatus({ athleteId: "a", state: "connected", lastImportAt: 5, lastFailureAt: null, keyExpiresAt: 9, lastFailureReason: "x" }),
    ).toEqual({ athleteId: "a", state: "connected", lastImportAt: 5, keyExpiresAt: 9, lastFailureReason: "x" });
  });

  it("throws for a value that is not a status, so a broken record is an error and not 'not connected'", () => {
    expect(() => parseGarminStatus("connected")).toThrow();
    expect(() => parseGarminStatus({ athleteId: "a", state: "active" })).toThrow();
    expect(() => parseGarminStatus({ state: "connected" })).toThrow();
    expect(() => parseGarminStatus({ athleteId: "a", state: "connected", lastImportAt: "yesterday" })).toThrow();
  });
});

describe("reasonOf", () => {
  it("returns the failure reason on one line, or undefined", () => {
    expect(reasonOf(status({ lastFailureReason: "Garmin said:\n  no" }))).toBe("Garmin said: no");
    expect(reasonOf(status({ lastFailureReason: "   " }))).toBeUndefined();
    expect(reasonOf(status())).toBeUndefined();
    expect(reasonOf(null)).toBeUndefined();
  });
});
