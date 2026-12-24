import { describe, expect, it } from "vitest";
import { findManualMatch, matchActivityToWorkout } from "./matching";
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

describe("findManualMatch", () => {
  const manual = (id: string, km: number, plannedWorkoutId?: string) => ({ id, log: { distanceMetres: km * 1000, plannedWorkoutId } });
  const workouts = [workout("wed", "2026-12-16", "easy", 8), workout("wed-2", "2026-12-16", "recovery", 4)];

  it("takes the manual run for the planned workout the activity matches, however far apart they are", () => {
    expect(findManualMatch(activity("2026-12-16", 8.1), workouts, [manual("m1", 3, "wed")], 1)?.id).toBe("m1");
  });

  it("takes the closest of several manual runs for that workout", () => {
    const found = findManualMatch(activity("2026-12-16", 8), workouts, [manual("far", 3, "wed"), manual("near", 7.8, "wed")], 1);
    expect(found?.id).toBe("near");
  });

  it("takes the only manual run of the day when the activity is the only one and the distance is about the same", () => {
    expect(findManualMatch(activity("2026-12-17", 10), [], [manual("m1", 9.2)], 1)?.id).toBe("m1");
    expect(findManualMatch(activity("2026-12-17", 10), [], [manual("m1", 13)], 1)?.id).toBe("m1");
  });

  it("leaves two runs when the distance differs a lot, or when there are two activities or two manual runs that day", () => {
    expect(findManualMatch(activity("2026-12-17", 10), [], [manual("m1", 4)], 1)).toBeUndefined();
    expect(findManualMatch(activity("2026-12-17", 10), [], [manual("m1", 10)], 2)).toBeUndefined();
    expect(findManualMatch(activity("2026-12-17", 10), [], [manual("m1", 10), manual("m2", 10)], 1)).toBeUndefined();
  });

  it("leaves a manual run for a different workout alone, and has nothing to take when there are none", () => {
    expect(findManualMatch(activity("2026-12-16", 8), workouts, [manual("m1", 4, "wed-2"), manual("m2", 8, "other")], 1)).toBeUndefined();
    expect(findManualMatch(activity("2026-12-16", 8), workouts, [], 1)).toBeUndefined();
  });
});


describe("strength workouts are never matched to a run (D-123)", () => {
  it("leaves a run unplanned when the only workout that day is strength", () => {
    expect(matchActivityToWorkout(activity("2026-12-16", 8), [workout("lift", "2026-12-16", "strength")])).toEqual({ matchedBy: "auto" });
  });

  it("picks the run, not the strength workout, on a day with both", () => {
    const workouts = [workout("lift", "2026-12-16", "strength"), workout("easy", "2026-12-16", "easy", 8)];
    expect(matchActivityToWorkout(activity("2026-12-16", 8), workouts)).toEqual({ plannedWorkoutId: "easy", matchedBy: "auto" });
  });
});
