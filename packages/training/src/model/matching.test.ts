import { describe, expect, it } from "vitest";
import { matchActivityToWorkout } from "./matching";
import type { PlannedWorkout } from "./records";

const workout = (id: string, date: string, type: PlannedWorkout["type"], km?: number): PlannedWorkout => ({
  id,
  planId: "p",
  athleteId: "a",
  date,
  title: id,
  type,
  distanceMetres: km === undefined ? undefined : km * 1000,
});

const activity = (date: string, km: number) => ({ date, distanceMetres: km * 1000 });

describe("matchActivityToWorkout", () => {
  it("matches the run planned on the same date", () => {
    const workouts = [workout("tue", "2026-12-15", "intervals", 10), workout("wed", "2026-12-16", "easy", 8)];
    expect(matchActivityToWorkout(activity("2026-12-16", 8.1), workouts)).toEqual({ plannedWorkoutId: "wed", matchedBy: "auto" });
  });

  it("is unplanned when nothing is planned that day", () => {
    const workouts = [workout("tue", "2026-12-15", "intervals", 10)];
    expect(matchActivityToWorkout(activity("2026-12-17", 5), workouts)).toEqual({ matchedBy: "auto" });
  });

  it("ignores rest workouts", () => {
    const workouts = [workout("rest", "2026-12-16", "rest")];
    expect(matchActivityToWorkout(activity("2026-12-16", 5), workouts)).toEqual({ matchedBy: "auto" });
  });

  it("picks the run with the closest distance when two are planned that day", () => {
    const workouts = [workout("easy", "2026-12-20", "easy", 8), workout("long", "2026-12-20", "long", 18)];
    expect(matchActivityToWorkout(activity("2026-12-20", 17.6), workouts).plannedWorkoutId).toBe("long");
    expect(matchActivityToWorkout(activity("2026-12-20", 7.5), workouts).plannedWorkoutId).toBe("easy");
  });

  it("keeps the athlete's own match over the date rule", () => {
    const workouts = [workout("tue", "2026-12-15", "intervals", 10), workout("wed", "2026-12-16", "easy", 8)];
    const existing = { matchedBy: "athlete" as const, plannedWorkoutId: "tue" };
    expect(matchActivityToWorkout(activity("2026-12-16", 8), workouts, existing)).toEqual({ plannedWorkoutId: "tue", matchedBy: "athlete" });
  });

  it("keeps an athlete's choice of no planned run", () => {
    const workouts = [workout("wed", "2026-12-16", "easy", 8)];
    expect(matchActivityToWorkout(activity("2026-12-16", 8), workouts, { matchedBy: "athlete" })).toEqual({ matchedBy: "athlete" });
  });

  it("re-runs the rule for an automatic match", () => {
    const workouts = [workout("wed", "2026-12-16", "easy", 8)];
    expect(matchActivityToWorkout(activity("2026-12-16", 8), workouts, { matchedBy: "auto", plannedWorkoutId: "old" })).toEqual({
      plannedWorkoutId: "wed",
      matchedBy: "auto",
    });
  });

  it("prefers a run with a distance over one without when distances are unknown", () => {
    const workouts = [workout("no-distance", "2026-12-16", "tempo"), workout("known", "2026-12-16", "easy", 8)];
    expect(matchActivityToWorkout(activity("2026-12-16", 8), workouts).plannedWorkoutId).toBe("known");
  });
});
