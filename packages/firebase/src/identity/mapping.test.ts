import { describe, expect, it } from "vitest";
import { toApplication, toApplications, toUserSummaries, toUserSummary } from "./mapping";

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

describe("toUserSummaries", () => {
  it("maps every user under users/, skipping entries that are not objects", () => {
    const users = toUserSummaries({
      sam: { profile: { displayName: "Sam Rivera", email: "sam@example.com" }, roles: ["coach", "admin"], status: "active" },
      stray: "not a user",
    });
    expect(users.map((u) => u.uid)).toEqual(["sam"]);
    expect(users[0]?.roles).toEqual(["coach", "admin"]);
  });

  it("returns an empty list when there are no users", () => {
    expect(toUserSummaries(null)).toEqual([]);
    expect(toUserSummaries(["not", "an", "object"])).toEqual([]);
  });
});

describe("toApplication", () => {
  const valid = { displayName: "Jo Park", email: "jo@example.com", reason: "I coach a club.", status: "pending", createdAt: 100 };

  it("maps a pending application", () => {
    expect(toApplication("jo", valid)).toEqual({ uid: "jo", ...valid });
  });

  it("keeps the decision fields when they are present", () => {
    expect(toApplication("jo", { ...valid, status: "approved", decidedAt: 200, decidedBy: "sam", note: "Checked." })).toMatchObject({
      status: "approved",
      decidedAt: 200,
      decidedBy: "sam",
      note: "Checked.",
    });
  });

  it("drops a record with an unknown status, or no reason or creation time", () => {
    expect(toApplication("jo", { ...valid, status: "maybe" })).toBeNull();
    expect(toApplication("jo", { ...valid, reason: undefined })).toBeNull();
    expect(toApplication("jo", { ...valid, createdAt: "yesterday" })).toBeNull();
    expect(toApplication("jo", null)).toBeNull();
  });
});

describe("toApplications", () => {
  it("keeps the valid applications and drops the rest", () => {
    const apps = toApplications({
      jo: { reason: "Club coach.", status: "pending", createdAt: 1 },
      bad: { reason: "Missing status", createdAt: 2 },
    });
    expect(apps.map((a) => a.uid)).toEqual(["jo"]);
  });

  it("returns an empty list when there are none", () => {
    expect(toApplications(undefined)).toEqual([]);
  });
});
