import { describe, expect, it } from "vitest";
import type { PlannedWorkout, RunLog } from "@milesstill/training/model";
import { computeClientSummary, windowBeforeToday, type ClientSummaryInput } from "./clientSummary";

const TODAY = "2026-12-20";
const NOW = Date.UTC(2026, 11, 20, 12);
const DAY = 24 * 60 * 60 * 1000;
const ATHLETE = "ath";
const COACH = "coach";

const run = (date: string, id = `w-${date}`, type: PlannedWorkout["type"] = "easy"): PlannedWorkout => ({
  id,
  planId: "p",
  athleteId: ATHLETE,
  date: date as PlannedWorkout["date"],
  title: "Run",
  type,
});

const log = (date: string, id = `l-${date}`): RunLog => ({
  id,
  athleteId: ATHLETE,
  date: date as RunLog["date"],
  source: "manual",
  distanceMetres: 5000,
  durationSeconds: 1500,
  createdAt: 1,
  updatedAt: 1,
});

function input(overrides: Partial<ClientSummaryInput> = {}): ClientSummaryInput {
  return {
    athleteId: ATHLETE,
    coachId: COACH,
    athleteDisplayName: "Alex Chen",
    today: TODAY,
    now: NOW,
    workouts7d: [],
    logs7d: [],
    messages: [],
    comments: [],
    ...overrides,
  };
}

describe("windowBeforeToday", () => {
  it("is the seven days before today, oldest first, not including today", () => {
    expect(windowBeforeToday(TODAY)).toEqual([
      "2026-12-13",
      "2026-12-14",
      "2026-12-15",
      "2026-12-16",
      "2026-12-17",
      "2026-12-18",
      "2026-12-19",
    ]);
  });
});

describe("computeClientSummary: runs", () => {
  it("counts a planned run before today with a log as completed, and one without as missed", () => {
    const summary = computeClientSummary(
      input({
        workouts7d: [run("2026-12-14"), run("2026-12-16"), run("2026-12-18")],
        logs7d: [log("2026-12-14"), log("2026-12-18")],
      }),
    );
    expect(summary).toMatchObject({ plannedRuns7d: 3, completedRuns7d: 2, missedRuns7d: 1 });
  });

  it("does not count today: a run planned for today is not missed yet", () => {
    const summary = computeClientSummary(input({ workouts7d: [run(TODAY)] }));
    expect(summary).toMatchObject({ plannedRuns7d: 0, missedRuns7d: 0, completedRuns7d: 0 });
  });

  it("leaves rest days out", () => {
    const summary = computeClientSummary(input({ workouts7d: [run("2026-12-15", "r", "rest")] }));
    expect(summary).toMatchObject({ plannedRuns7d: 0, missedRuns7d: 0 });
  });

  it("ignores workouts and logs outside the window", () => {
    const summary = computeClientSummary(input({ workouts7d: [run("2026-12-01"), run("2026-12-12")], logs7d: [log("2026-12-12")] }));
    expect(summary).toMatchObject({ plannedRuns7d: 0, completedRuns7d: 0, missedRuns7d: 0 });
  });

  it("counts each planned run on a day (two runs, no log: two missed)", () => {
    const summary = computeClientSummary(input({ workouts7d: [run("2026-12-15", "a"), run("2026-12-15", "b")] }));
    expect(summary).toMatchObject({ plannedRuns7d: 2, missedRuns7d: 2 });
  });

  it("a log on a planned day counts that day's runs as completed", () => {
    const summary = computeClientSummary(input({ workouts7d: [run("2026-12-15", "a"), run("2026-12-15", "b")], logs7d: [log("2026-12-15")] }));
    expect(summary).toMatchObject({ plannedRuns7d: 2, completedRuns7d: 2, missedRuns7d: 0 });
  });

  it("passes the last log date through, and leaves it out when there is none", () => {
    expect(computeClientSummary(input({ lastLogDate: "2026-11-02" }))).toHaveProperty("lastLogDate", "2026-11-02");
    expect(computeClientSummary(input())).not.toHaveProperty("lastLogDate");
  });

  it("sets the athlete, the display name, and updatedAt", () => {
    expect(computeClientSummary(input())).toMatchObject({ athleteId: ATHLETE, displayName: "Alex Chen", updatedAt: NOW });
  });
});

describe("computeClientSummary: messages", () => {
  it("counts athlete messages sent after the coach's last message", () => {
    const summary = computeClientSummary(
      input({
        messages: [
          { senderId: ATHLETE, sentAt: 100 },
          { senderId: COACH, sentAt: 200 },
          { senderId: ATHLETE, sentAt: 300 },
          { senderId: ATHLETE, sentAt: 400 },
        ],
      }),
    );
    expect(summary.unreadMessages).toBe(2);
  });

  it("counts every athlete message when the coach has not written", () => {
    const summary = computeClientSummary(input({ messages: [{ senderId: ATHLETE, sentAt: 1 }, { senderId: ATHLETE, sentAt: 2 }] }));
    expect(summary.unreadMessages).toBe(2);
  });

  it("is zero when the coach answered last", () => {
    const summary = computeClientSummary(input({ messages: [{ senderId: ATHLETE, sentAt: 1 }, { senderId: COACH, sentAt: 2 }] }));
    expect(summary.unreadMessages).toBe(0);
  });
});

describe("computeClientSummary: comments", () => {
  it("counts athlete comments on a run after the coach's last comment on that run", () => {
    const summary = computeClientSummary(
      input({
        comments: [
          { logId: "l1", authorId: ATHLETE, createdAt: NOW - 3 * DAY },
          { logId: "l1", authorId: COACH, createdAt: NOW - 2 * DAY },
          { logId: "l1", authorId: ATHLETE, createdAt: NOW - DAY },
          { logId: "l2", authorId: ATHLETE, createdAt: NOW - 2 * DAY },
        ],
      }),
    );
    expect(summary.unreadComments).toBe(2);
  });

  it("does not count comments older than 14 days", () => {
    const summary = computeClientSummary(input({ comments: [{ logId: "l1", authorId: ATHLETE, createdAt: NOW - 15 * DAY }] }));
    expect(summary.unreadComments).toBe(0);
  });

  it("does not count the coach's own comments", () => {
    const summary = computeClientSummary(input({ comments: [{ logId: "l1", authorId: COACH, createdAt: NOW - DAY }] }));
    expect(summary.unreadComments).toBe(0);
  });
});

describe("computeClientSummary and injuries", () => {
  it("counts the open injuries and names the worst, ignoring healed ones", () => {
    const summary = computeClientSummary(input({ injuries: [{ status: "open", severity: "noticed" }, { status: "open", severity: "managing" }, { status: "healed", severity: "needs-attention" }] }));
    expect(summary).toMatchObject({ openInjuries: 2, worstInjury: "managing" });
  });

  it("leaves the fields out when no injury is open, so the row is the row it has always been", () => {
    for (const injuries of [undefined, [], [{ status: "healed" as const, severity: "needs-attention" as const }]]) {
      const summary = computeClientSummary(input({ injuries }));
      expect(summary).not.toHaveProperty("openInjuries");
      expect(summary).not.toHaveProperty("worstInjury");
    }
  });
});


describe("strength in the coach's summary (D-123)", () => {
  const lift = (date: string, id = `s-${date}`): PlannedWorkout => ({ id, planId: "p", athleteId: ATHLETE, date: date as PlannedWorkout["date"], title: "Strength", type: "strength", durationSeconds: 2700 });
  const session = (date: string) => ({ date: date as PlannedWorkout["date"] });

  it("counts strength sessions and planned strength workouts apart from runs", () => {
    const summary = computeClientSummary(
      input({ workouts7d: [lift("2026-12-16"), lift("2026-12-18")], strengthSessions7d: [session("2026-12-16")] }),
    );
    expect(summary).toMatchObject({ strengthPlanned7d: 2, strengthSessions7d: 1, plannedRuns7d: 0, completedRuns7d: 0, missedRuns7d: 0 });
  });

  it("never marks a planned strength workout as a missed run, so it never raises the flag", () => {
    const summary = computeClientSummary(input({ workouts7d: [lift("2026-12-16")] }));
    expect(summary.missedRuns7d).toBe(0);
    expect(summary).not.toHaveProperty("strengthSessions7d");
  });

  it("a strength session never completes a planned run on its day", () => {
    const summary = computeClientSummary(input({ workouts7d: [run("2026-12-16")], strengthSessions7d: [session("2026-12-16")] }));
    expect(summary).toMatchObject({ missedRuns7d: 1, completedRuns7d: 0 });
  });

  it("counts only sessions in the seven days before today, not today and not earlier", () => {
    const outside = computeClientSummary(input({ strengthSessions7d: [session("2026-11-01"), session("2026-12-20")] }));
    expect(outside).not.toHaveProperty("strengthSessions7d");
    const inside = computeClientSummary(input({ strengthSessions7d: [session("2026-11-01"), session("2026-12-19")] }));
    expect(inside.strengthSessions7d).toBe(1);
  });
});
