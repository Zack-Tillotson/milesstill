import { describe, expect, it } from "vitest";
import { hasAccess, parseRoles } from "./roles";

describe("parseRoles", () => {
  it("keeps the roles it knows", () => {
    expect(parseRoles(["coach", "athlete"])).toEqual(["coach", "athlete"]);
  });

  it("drops anything it does not know", () => {
    expect(parseRoles(["coach", "superuser", 7, null])).toEqual(["coach"]);
  });

  it("removes duplicates", () => {
    expect(parseRoles(["athlete", "athlete"])).toEqual(["athlete"]);
  });

  it("treats malformed data as no roles", () => {
    expect(parseRoles(undefined)).toEqual([]);
    expect(parseRoles("admin")).toEqual([]);
    expect(parseRoles({ admin: true })).toEqual([]);
  });
});

describe("hasAccess", () => {
  it("lets any signed-in user through when no role is required", () => {
    expect(hasAccess([], [])).toBe(true);
  });

  it("needs one of the required roles", () => {
    expect(hasAccess(["athlete"], ["coach", "admin"])).toBe(false);
    expect(hasAccess(["athlete", "coach"], ["coach"])).toBe(true);
  });

  it("gives a user with no role nothing role-specific", () => {
    expect(hasAccess([], ["athlete"])).toBe(false);
  });
});
