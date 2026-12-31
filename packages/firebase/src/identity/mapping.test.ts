import { describe, expect, it } from "vitest";
import { toUserSummary } from "./mapping";

describe("toUserSummary", () => {
  it("reads the profile, roles and status", () => {
    expect(
      toUserSummary("alex", {
        profile: { displayName: "Alex Chen", email: "alex@example.com", createdAt: 1 },
        roles: ["athlete"],
        status: "active",
      }),
    ).toEqual({ uid: "alex", displayName: "Alex Chen", email: "alex@example.com", roles: ["athlete"], status: "active" });
  });

  it("drops roles it does not know, and duplicates", () => {
    expect(toUserSummary("x", { profile: {}, roles: ["coach", "owner", "coach", 3], status: "active" }).roles).toEqual(["coach"]);
  });

  it("reads a missing status as a new account (null), not as pending", () => {
    expect(toUserSummary("x", { profile: {}, roles: ["admin"] }).status).toBeNull();
    expect(toUserSummary("x", { profile: {}, roles: [], status: "superuser" }).status).toBeNull();
    expect(toUserSummary("x", { profile: {}, roles: [], status: "pending" }).status).toBe("pending");
  });

  it("leaves the name and email empty when the profile is missing", () => {
    expect(toUserSummary("x", null)).toEqual({ uid: "x", displayName: "", email: "", roles: [], status: null });
  });
});
