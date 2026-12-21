import { describe, expect, it } from "vitest";
import { ROLES } from "../roles";
import { USER_STATUSES, APPLICATION_STATUSES } from "./records";
import {
  applicationStatusLabel,
  applicationStatusTone,
  roleLabel,
  userStatusLabel,
  userStatusTone,
} from "./labels";
import { formatShortDate } from "./format";

describe("labels", () => {
  it("names every role and status for people to read", () => {
    expect(ROLES.map(roleLabel)).toEqual(["Admin", "Coach", "Athlete"]);
    expect(USER_STATUSES.map(userStatusLabel)).toEqual(["Active", "Suspended", "Pending"]);
    expect(APPLICATION_STATUSES.map(applicationStatusLabel)).toEqual(["Pending", "Approved", "Rejected"]);
  });

  it("colours an active account green, a suspended one red, and a pending one amber", () => {
    expect(userStatusTone("active")).toBe("success");
    expect(userStatusTone("suspended")).toBe("error");
    expect(userStatusTone("pending")).toBe("warning");
  });

  it("reads a missing status as a new account, not as pending", () => {
    expect(userStatusLabel(null)).toBe("New account");
    expect(userStatusTone(null)).toBe("neutral");
    expect(userStatusLabel("pending")).toBe("Pending");
  });

  it("colours application decisions", () => {
    expect(applicationStatusTone("approved")).toBe("success");
    expect(applicationStatusTone("rejected")).toBe("error");
    expect(applicationStatusTone("pending")).toBe("warning");
  });
});

describe("formatShortDate", () => {
  it("formats a day as day, short month and year", () => {
    // Noon UTC, so the same calendar day in every time zone from UTC-11 to UTC+11.
    expect(formatShortDate(Date.UTC(2026, 11, 14, 12))).toBe("14 Dec 2026");
  });
});
