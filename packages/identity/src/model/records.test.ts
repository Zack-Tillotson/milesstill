import { describe, expect, it } from "vitest";
import { isUserStatus, parseUserStatus } from "./records";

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
