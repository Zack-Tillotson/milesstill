import { describe, expect, it } from "vitest";
import { canDecideApplication, canSetUserStatus, isUserStatus, parseUserStatus, ROLE_GRANTED_ON_APPROVAL } from "./records";

describe("isUserStatus", () => {
  it("accepts the three statuses", () => {
    expect(["active", "suspended", "pending"].every(isUserStatus)).toBe(true);
  });

  it("rejects anything else", () => {
    expect(isUserStatus("deleted")).toBe(false);
    expect(isUserStatus(undefined)).toBe(false);
    expect(isUserStatus(1)).toBe(false);
  });
});

describe("parseUserStatus", () => {
  it("returns a status as it is, and null for a missing or unknown value", () => {
    expect(parseUserStatus("suspended")).toBe("suspended");
    expect(parseUserStatus(undefined)).toBeNull();
    expect(parseUserStatus(null)).toBeNull();
    expect(parseUserStatus("superuser")).toBeNull();
  });
});

describe("canDecideApplication", () => {
  it("allows a decision only on a pending application", () => {
    expect(canDecideApplication("pending")).toBe(true);
    expect(canDecideApplication("approved")).toBe(false);
    expect(canDecideApplication("rejected")).toBe(false);
  });
});

describe("canSetUserStatus", () => {
  it("moves an account between active and suspended", () => {
    expect(canSetUserStatus("active", "suspended")).toBe(true);
    expect(canSetUserStatus("suspended", "active")).toBe(true);
  });

  it("refuses a no-op change", () => {
    expect(canSetUserStatus("active", "active")).toBe(false);
  });

  it("refuses to bypass the application decision for a pending account", () => {
    expect(canSetUserStatus("pending", "active")).toBe(false);
    expect(canSetUserStatus("pending", "suspended")).toBe(false);
  });

  it("refuses a status change for a new account with no status", () => {
    expect(canSetUserStatus(null, "active")).toBe(false);
    expect(canSetUserStatus(null, "suspended")).toBe(false);
  });
});

describe("ROLE_GRANTED_ON_APPROVAL", () => {
  it("is coach", () => {
    expect(ROLE_GRANTED_ON_APPROVAL).toBe("coach");
  });
});
