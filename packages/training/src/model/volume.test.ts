import { describe, expect, it } from "vitest";
import { adherencePercent, progressSummary, weeklyVolume } from "./volume";
import type { PlannedWorkout, RunLog } from "./records";

const run = (date: string, km: number, type: PlannedWorkout["type"] = "easy"): PlannedWorkout => ({
  id: `${date}-${type}`,
  planId: "p",
  athleteId: "a",
  date,
  title: type,
  type,
  distanceMetres: km * 1000,
});

const rest = (date: string): PlannedWorkout => ({ id: `${date}-rest`, planId: "p", athleteId: "a", date, title: "Rest", type: "rest" });

const log = (date: string, km: number): RunLog => ({
  id: `log-${date}-${km}`,
  athleteId: "a",
  date,
  source: "manual",
  distanceMetres: km * 1000,
  durationSeconds: 2400,
  createdAt: 0,
  updatedAt: 0,
});

describe("weeklyVolume", () => {
  it("sums planned and actual distance, and counts runs planned and done", () => {
    const workouts = [run("2026-12-14", 8), run("2026-12-16", 12, "tempo"), rest("2026-12-15"), run("2026-12-20", 18, "long")];
    const logs = [log("2026-12-14", 8.2), log("2026-12-17", 5)];
    const [week] = weeklyVolume(["2026-12-14"], workouts, logs);
    expect(week.plannedMetres).toBe(38000);
    expect(week.actualMetres).toBe(13200);
    expect(week.plannedRuns).toBe(3);
    expect(week.completedRuns).toBe(1);
  });

  it("keeps each week separate and gives zero for an empty week", () => {
    const weeks = weeklyVolume(["2026-12-07", "2026-12-14"], [run("2026-12-08", 10)], []);
    expect(weeks.map((w) => w.plannedMetres)).toEqual([10000, 0]);
  });
});

describe("adherencePercent", () => {
  it("counts only runs due on or before today", () => {
    const workouts = [run("2026-12-14", 8), run("2026-12-16", 8), run("2026-12-22", 8)];
    expect(adherencePercent(workouts, [log("2026-12-14", 8)], "2026-12-20")).toBe(50);
  });

  it("is null when no run is due yet, and ignores rest", () => {
    expect(adherencePercent([run("2026-12-22", 8)], [], "2026-12-20")).toBeNull();
    expect(adherencePercent([rest("2026-12-14")], [], "2026-12-20")).toBeNull();
  });

  it("rounds to a whole percent", () => {
    const workouts = [run("2026-12-14", 8), run("2026-12-15", 8), run("2026-12-16", 8)];
    expect(adherencePercent(workouts, [log("2026-12-14", 8)], "2026-12-20")).toBe(33);
  });
});

describe("progressSummary", () => {
  it("gives this week's figures, adherence and the longest run", () => {
    const workouts = [run("2026-12-14", 8), run("2026-12-16", 12, "tempo"), run("2026-12-20", 18, "long")];
    const logs = [log("2026-12-14", 8), log("2026-12-16", 11), log("2026-12-19", 21)];
    expect(progressSummary(workouts, logs, "2026-12-20")).toEqual({
      thisWeekMetres: 40000,
      thisWeekPlannedRuns: 3,
      thisWeekCompletedRuns: 2,
      adherencePercent: 67,
      longestRunMetres: 21000,
    });
  });

  it("is empty when there is nothing to show", () => {
    expect(progressSummary([], [], "2026-12-20")).toEqual({
      thisWeekMetres: 0,
      thisWeekPlannedRuns: 0,
      thisWeekCompletedRuns: 0,
      adherencePercent: null,
      longestRunMetres: 0,
    });
  });
});

describe("strength workouts are not runs (D-123)", () => {
  const lift = { id: "lift", planId: "p", athleteId: "a", date: "2027-01-05", title: "Strength", type: "strength" as const, durationSeconds: 2700 };

  it("does not count a strength workout as a planned run, a done run or a due run", () => {
    const [week] = weeklyVolume(["2027-01-04"], [lift], []);
    expect(week).toMatchObject({ plannedRuns: 0, completedRuns: 0, plannedMetres: 0 });
    expect(adherencePercent([lift], [], "2027-01-10")).toBeNull();
  });
});
