import { describe, expect, it } from "vitest";
import { userRolesPath } from "./roles";

describe("userRolesPath", () => {
  it("is under the user's own record", () => {
    expect(userRolesPath("abc123")).toBe("users/abc123/roles");
  });
});
