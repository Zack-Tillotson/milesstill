import { describe, expect, it } from "vitest";
import type { UserSummary } from "../ports";
import { sortUsers, toggleRole, wouldLeaveNoActiveAdmin } from "./users";

const user = (uid: string, roles: UserSummary["roles"], status: UserSummary["status"] = "active", displayName = uid): UserSummary => ({
  uid,
  displayName,
  email: `${uid}@example.com`,
  roles,
  status,
});

describe("wouldLeaveNoActiveAdmin", () => {
  it("blocks removing the admin role from the only active admin", () => {
    const users = [user("sam", ["admin", "coach"]), user("alex", ["athlete"])];
    expect(wouldLeaveNoActiveAdmin(users, "sam", { roles: ["coach"] })).toBe(true);
  });

  it("allows removing the admin role when another active admin remains", () => {
    const users = [user("sam", ["admin"]), user("kim", ["admin"])];
    expect(wouldLeaveNoActiveAdmin(users, "sam", { roles: [] })).toBe(false);
  });

  it("does not count a suspended admin as one that remains", () => {
    const users = [user("sam", ["admin"]), user("kim", ["admin"], "suspended")];
    expect(wouldLeaveNoActiveAdmin(users, "sam", { roles: [] })).toBe(true);
  });

  it("blocks suspending the only active admin", () => {
    const users = [user("sam", ["admin"]), user("alex", ["athlete"])];
    expect(wouldLeaveNoActiveAdmin(users, "sam", { status: "suspended" })).toBe(true);
  });

  it("allows suspending an admin while another active admin remains", () => {
    const users = [user("sam", ["admin"]), user("kim", ["admin"])];
    expect(wouldLeaveNoActiveAdmin(users, "sam", { status: "suspended" })).toBe(false);
  });

  it("allows any change to a user who is not an active admin", () => {
    const users = [user("sam", ["admin"]), user("alex", ["athlete"]), user("jo", [], "pending")];
    expect(wouldLeaveNoActiveAdmin(users, "alex", { roles: [] })).toBe(false);
    expect(wouldLeaveNoActiveAdmin(users, "jo", { status: "suspended" })).toBe(false);
  });

  it("allows a change that keeps the admin role and the active status", () => {
    const users = [user("sam", ["admin"])];
    expect(wouldLeaveNoActiveAdmin(users, "sam", { roles: ["admin", "coach"] })).toBe(false);
  });

  it("returns false for an unknown user", () => {
    expect(wouldLeaveNoActiveAdmin([], "nobody", { roles: [] })).toBe(false);
  });
});

describe("toggleRole", () => {
  it("switches a role on, in the order of ROLES", () => {
    expect(toggleRole(["athlete"], "admin", true)).toEqual(["admin", "athlete"]);
  });
  it("switches a role off", () => {
    expect(toggleRole(["admin", "coach"], "coach", false)).toEqual(["admin"]);
  });
  it("does not duplicate a role that is already on", () => {
    expect(toggleRole(["coach"], "coach", true)).toEqual(["coach"]);
  });
});

describe("sortUsers", () => {
  it("sorts by name, then uid, without changing the input", () => {
    const input = [user("b", [], "active", "Sam Rivera"), user("a", [], "active", "Alex Chen"), user("c", [], "active", "Sam Rivera")];
    expect(sortUsers(input).map((u) => u.uid)).toEqual(["a", "b", "c"]);
    expect(input.map((u) => u.uid)).toEqual(["b", "a", "c"]);
  });
  it("uses the email when there is no name", () => {
    const input = [user("z", [], "active", ""), user("y", [], "active", "Ada")];
    expect(sortUsers(input).map((u) => u.uid)).toEqual(["y", "z"]);
  });
});
