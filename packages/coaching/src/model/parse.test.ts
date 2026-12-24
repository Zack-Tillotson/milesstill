import { describe, expect, it } from "vitest";
import { listValues, parseClientSummaries, parseCoachProfile, parseInvitation } from "./parse";

describe("parseInvitation", () => {
  const good = { coachId: "coach-sam", coachDisplayName: "Sam Rivera", status: "pending", createdAt: 1, expiresAt: 2 };
  it("reads a stored invitation and keeps optional fields", () => {
    expect(parseInvitation("i1", { ...good, athleteLabel: "Alex" })).toEqual({ ...good, id: "i1", athleteLabel: "Alex" });
  });
  it("refuses an unknown status or missing times", () => {
    expect(parseInvitation("i1", { ...good, status: "open" })).toBeNull();
    expect(parseInvitation("i1", { ...good, expiresAt: undefined })).toBeNull();
    expect(parseInvitation("i1", null)).toBeNull();
  });
});

describe("parseClientSummaries", () => {
  it("reads each athlete keyed by id and skips malformed entries", () => {
    const out = parseClientSummaries({
      "athlete-alex": { displayName: "Alex Chen", lastLogDate: "2026-12-19", missedRuns7d: 1, plannedRuns7d: 4, completedRuns7d: 3, unreadMessages: 2 },
      "athlete-bad": "nope",
      "athlete-jo": { displayName: "Jo Park", lastLogDate: "19/12/2026" },
    });
    expect(out).toHaveLength(2);
    expect(out[0]).toMatchObject({ athleteId: "athlete-alex", lastLogDate: "2026-12-19", missedRuns7d: 1, unreadMessages: 2, unreadComments: 0 });
    expect(out[1]).toMatchObject({ athleteId: "athlete-jo", displayName: "Jo Park", missedRuns7d: 0 });
    expect(out[1]).not.toHaveProperty("lastLogDate");
  });
  it("returns nothing for an empty dashboard", () => {
    expect(parseClientSummaries(null)).toEqual([]);
  });
  it("reads the strength counts when there are some, and leaves them out of a row without any (D-123)", () => {
    const out = parseClientSummaries({
      a: { displayName: "A", strengthSessions7d: 2, strengthPlanned7d: 3 },
      b: { displayName: "B", strengthSessions7d: 0 },
    });
    expect(out[0]).toMatchObject({ strengthSessions7d: 2, strengthPlanned7d: 3 });
    expect(out[1]).not.toHaveProperty("strengthSessions7d");
    expect(out[1]).not.toHaveProperty("strengthPlanned7d");
  });
});

describe("parseCoachProfile", () => {
  it("reads lists stored as objects and drops bad offerings", () => {
    const profile = parseCoachProfile("sam", {
      displayName: "Sam Rivera",
      bio: "Bio",
      qualifications: { "0": "RRCA", "1": "Coach" },
      offerings: [{ id: "o1", name: "Plan", description: "", priceText: "80 a month" }, { name: "no id" }],
      updatedAt: 5,
    });
    expect(profile).toEqual({
      coachId: "sam",
      displayName: "Sam Rivera",
      bio: "Bio",
      qualifications: ["RRCA", "Coach"],
      offerings: [{ id: "o1", name: "Plan", description: "", priceText: "80 a month" }],
      updatedAt: 5,
    });
  });
  it("returns null when there is no profile", () => {
    expect(parseCoachProfile("sam", null)).toBeNull();
  });
});

describe("listValues", () => {
  it("accepts arrays and objects and drops empties", () => {
    expect(listValues(["a", null, "b"])).toEqual(["a", "b"]);
    expect(listValues({ x: 1 })).toEqual([1]);
    expect(listValues("nope")).toEqual([]);
  });
});

describe("parseClientSummaries and injuries", () => {
  const row = { displayName: "Alex Chen", missedRuns7d: 0, plannedRuns7d: 4, completedRuns7d: 4, unreadMessages: 0, unreadComments: 0 };

  it("reads the open injuries and the worst one", () => {
    const [alex] = parseClientSummaries({ a: { ...row, openInjuries: 2, worstInjury: "needs-attention" } });
    expect(alex).toMatchObject({ openInjuries: 2, worstInjury: "needs-attention" });
  });

  it("reads a row written before injuries existed as having none, and drops a severity it does not know", () => {
    const [old, odd] = parseClientSummaries({ a: row, b: { ...row, openInjuries: 1, worstInjury: "dire" } });
    expect(old).not.toHaveProperty("openInjuries");
    expect(old).not.toHaveProperty("worstInjury");
    expect(odd).toMatchObject({ openInjuries: 1 });
    expect(odd).not.toHaveProperty("worstInjury");
  });
});

