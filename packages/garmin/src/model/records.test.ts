import { describe, expect, it } from "vitest";
import { canImport, FAILURE_REASON_MAX_LENGTH, GARMIN_STATES, nextGarminState, safeFailureReason } from "./records";

describe("nextGarminState", () => {
  it("connects from any state", () => {
    for (const state of GARMIN_STATES) expect(nextGarminState(state, "connect")).toBe("connected");
  });

  it("disconnects from any state", () => {
    for (const state of GARMIN_STATES) expect(nextGarminState(state, "disconnect")).toBe("disconnected");
  });

  it("asks for a reconnect only when a connected key is rejected", () => {
    expect(nextGarminState("connected", "auth-failed")).toBe("needs-reconnect");
    expect(nextGarminState("needs-reconnect", "auth-failed")).toBe("needs-reconnect");
    expect(nextGarminState("disconnected", "auth-failed")).toBe("disconnected");
  });
});

describe("canImport", () => {
  it("imports only while connected", () => {
    expect(canImport("connected")).toBe(true);
    expect(canImport("needs-reconnect")).toBe(false);
    expect(canImport("disconnected")).toBe(false);
  });
});

describe("safeFailureReason", () => {
  it("collapses whitespace to one line", () => {
    expect(safeFailureReason("  Garmin said:\n\n  401   Unauthorized ")).toBe("Garmin said: 401 Unauthorized");
  });

  it("truncates long text", () => {
    expect(safeFailureReason("a".repeat(500))).toHaveLength(FAILURE_REASON_MAX_LENGTH);
  });
});
