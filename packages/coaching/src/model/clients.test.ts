import { describe, expect, it } from "vitest";
import type { ClientSummary } from "./records";
import { attentionReasons, countNeedingAttention, needsAttention, sortClientSummaries } from "./clients";

function summary(overrides: Partial<ClientSummary> & { athleteId: string }): ClientSummary {
  return {
    displayName: "Athlete",
    missedRuns7d: 0,
    plannedRuns7d: 4,
    completedRuns7d: 4,
    unreadMessages: 0,
    unreadComments: 0,
    updatedAt: 1,
    ...overrides,
  };
}

describe("needsAttention", () => {
  it("is false when nothing is missed or unread", () => {
    expect(needsAttention(summary({ athleteId: "a" }))).toBe(false);
  });
  it("is true for a missed run in the last seven days", () => {
    expect(needsAttention(summary({ athleteId: "a", missedRuns7d: 1 }))).toBe(true);
  });
  it("is true for an unread message or comment", () => {
    expect(needsAttention(summary({ athleteId: "a", unreadMessages: 2 }))).toBe(true);
    expect(needsAttention(summary({ athleteId: "a", unreadComments: 1 }))).toBe(true);
  });
});

describe("attentionReasons", () => {
  it("lists every reason in a fixed order", () => {
    expect(attentionReasons(summary({ athleteId: "a", missedRuns7d: 2, unreadMessages: 1, unreadComments: 3 }))).toEqual([
      "missed-runs",
      "unread-messages",
      "unread-comments",
    ]);
  });
  it("is empty when there is nothing to attend to", () => {
    expect(attentionReasons(summary({ athleteId: "a" }))).toEqual([]);
  });
});

describe("sortClientSummaries", () => {
  it("puts athletes needing attention first, then by name", () => {
    const sorted = sortClientSummaries([
      summary({ athleteId: "z", displayName: "Zed" }),
      summary({ athleteId: "j", displayName: "Jo Park", missedRuns7d: 1 }),
      summary({ athleteId: "a", displayName: "alex chen" }),
      summary({ athleteId: "b", displayName: "Bea", unreadMessages: 1 }),
    ]);
    expect(sorted.map((s) => s.athleteId)).toEqual(["b", "j", "a", "z"]);
  });
  it("does not mutate its input", () => {
    const input = [summary({ athleteId: "b", displayName: "B" }), summary({ athleteId: "a", displayName: "A" })];
    sortClientSummaries(input);
    expect(input.map((s) => s.athleteId)).toEqual(["b", "a"]);
  });
});

describe("countNeedingAttention", () => {
  it("counts athletes that need attention", () => {
    expect(
      countNeedingAttention([
        summary({ athleteId: "a" }),
        summary({ athleteId: "b", missedRuns7d: 1 }),
        summary({ athleteId: "c", unreadComments: 1 }),
      ]),
    ).toBe(2);
  });
});

describe("injuries on the roster", () => {
  it("raises a flag, first in the list, only for an injury that needs attention", () => {
    expect(attentionReasons(summary({ athleteId: "a", worstInjury: "needs-attention", missedRuns7d: 1, unreadMessages: 1 }))).toEqual(["injury", "missed-runs", "unread-messages"]);
    expect(needsAttention(summary({ athleteId: "a", worstInjury: "needs-attention" }))).toBe(true);
  });

  it("leaves an injury that is noticed or being managed as information, not a flag", () => {
    expect(needsAttention(summary({ athleteId: "a", worstInjury: "managing", openInjuries: 1 }))).toBe(false);
    expect(needsAttention(summary({ athleteId: "a", worstInjury: "noticed", openInjuries: 2 }))).toBe(false);
    expect(needsAttention(summary({ athleteId: "a" }))).toBe(false);
  });
});

