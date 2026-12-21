import { describe, expect, it } from "vitest";
import { grantedAccount, parseGrantArgs } from "./grant";

describe("parseGrantArgs", () => {
  it("reads an email and a list of roles", () => {
    expect(parseGrantArgs(["Owner@Example.com", "admin,coach,athlete"])).toEqual({
      email: "owner@example.com",
      roles: ["admin", "coach", "athlete"],
    });
  });

  it("trims spaces around roles and removes duplicates", () => {
    expect(parseGrantArgs(["a@b.co", " coach , coach,athlete "]).roles).toEqual(["coach", "athlete"]);
  });

  it("refuses an unknown role instead of dropping it", () => {
    expect(() => parseGrantArgs(["a@b.co", "coach,superuser"])).toThrow(/Unknown role\(s\): superuser/);
  });

  it("refuses a missing or malformed email", () => {
    expect(() => parseGrantArgs([])).toThrow(/email address/);
    expect(() => parseGrantArgs(["not-an-email", "coach"])).toThrow(/email address/);
  });

  it("refuses a missing role list", () => {
    expect(() => parseGrantArgs(["a@b.co"])).toThrow(/at least one role/);
    expect(() => parseGrantArgs(["a@b.co", " , "])).toThrow(/at least one role/);
  });
});

describe("grantedAccount", () => {
  it("is the roles with an active status", () => {
    expect(grantedAccount(["coach", "athlete"])).toEqual({ roles: ["coach", "athlete"], status: "active" });
  });

  it("ignores a literal -- that pnpm passes through", () => {
    expect(parseGrantArgs(["--", "owner@example.com", "admin,coach,athlete"])).toEqual({
      email: "owner@example.com",
      roles: ["admin", "coach", "athlete"],
    });
  });
});
