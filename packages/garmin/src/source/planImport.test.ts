import { describe, expect, it } from "vitest";
import { planImport } from "./planImport";
import type { GarminImportedActivity } from "./convert";
import type { PlannedWorkout } from "@milesstill/training";

const activity = (overrides: Partial<GarminImportedActivity> & { externalId: string }): GarminImportedActivity => ({
  startTime: Date.parse("2026-12-18T07:00:00Z"),
  date: "2026-12-18",
  distanceMetres: 10_000,
  durationSeconds: 3_000,
  ...overrides,
});

const workout = (overrides: Partial<PlannedWorkout> & { id: string }): PlannedWorkout => ({
  planId: "plan-1",
  athleteId: "athlete-alex",
  date: "2026-12-18",
  title: "Easy run",
  type: "easy",
  ...overrides,
});

const base = { athleteId: "athlete-alex", existingExternalIds: new Set<string>(), workoutsByDate: {} };

describe("planImport", () => {
  it("creates a garmin log for each new activity, with its meters, seconds and zone", () => {
    const plan = planImport({
      ...base,
      activities: [activity({ externalId: "1", zone: 3, zoneSeconds: [0, 0, 1800, 0, 0] })],
    });
    expect(plan.skipped).toEqual([]);
    expect(plan.create).toEqual([
      {
        externalId: "1",
        log: {
          athleteId: "athlete-alex",
          date: "2026-12-18",
          source: "garmin",
          distanceMetres: 10_000,
          durationSeconds: 3_000,
          externalId: "1",
          zone: 3,
        },
      },
    ]);
  });

  it("works out the dominant zone from zone seconds when the activity has no zone", () => {
    const [created] = planImport({
      ...base,
      activities: [activity({ externalId: "1", zoneSeconds: [10, 20, 500, 30, 0] })],
    }).create;
    expect(created.log.zone).toBe(3);
  });

  it("leaves optional fields out rather than setting them to undefined", () => {
    const [created] = planImport({ ...base, activities: [activity({ externalId: "1" })] }).create;
    expect(Object.keys(created.log)).not.toContain("zone");
    expect(Object.keys(created.log)).not.toContain("plannedWorkoutId");
    expect(Object.keys(created.log)).not.toContain("matchedBy");
    expect(Object.values(created.log)).not.toContain(undefined);
  });

  it("never writes an externalId that already exists", () => {
    const plan = planImport({
      ...base,
      existingExternalIds: new Set(["1"]),
      activities: [activity({ externalId: "1" }), activity({ externalId: "2" })],
    });
    expect(plan.create.map((c) => c.externalId)).toEqual(["2"]);
    expect(plan.skipped).toEqual([{ externalId: "1", reason: "already-imported" }]);
  });

  it("never writes the same externalId twice in one batch", () => {
    const plan = planImport({
      ...base,
      activities: [activity({ externalId: "7" }), activity({ externalId: "7", distanceMetres: 1 }), activity({ externalId: "8" })],
    });
    expect(plan.create.map((c) => c.externalId)).toEqual(["7", "8"]);
    expect(plan.create[0].log.distanceMetres).toBe(10_000);
    expect(plan.skipped).toEqual([{ externalId: "7", reason: "duplicate-in-batch" }]);
  });

  it("matches a run to the first running workout on its day, and marks it auto", () => {
    const plan = planImport({
      ...base,
      activities: [activity({ externalId: "1" })],
      workoutsByDate: {
        "2026-12-18": [workout({ id: "rest-1", type: "rest" }), workout({ id: "long-1", type: "long" }), workout({ id: "easy-1" })],
      },
    });
    expect(plan.create[0].log).toMatchObject({ plannedWorkoutId: "long-1", matchedBy: "auto" });
  });

  it("leaves a run unmatched when the day has only rest or cross-training", () => {
    const plan = planImport({
      ...base,
      activities: [activity({ externalId: "1" })],
      workoutsByDate: { "2026-12-18": [workout({ id: "x", type: "cross" })] },
    });
    expect(plan.create[0].log.plannedWorkoutId).toBeUndefined();
    expect(plan.create[0].log.matchedBy).toBeUndefined();
  });

  it("does not match a run on a different day", () => {
    const plan = planImport({
      ...base,
      activities: [activity({ externalId: "1", date: "2026-12-18" })],
      workoutsByDate: { "2026-12-19": [workout({ id: "tomorrow", date: "2026-12-19" })] },
    });
    expect(plan.create[0].log.plannedWorkoutId).toBeUndefined();
  });

  it("uses a matcher the caller passes in, such as training's matchActivityToWorkout", () => {
    const plan = planImport({
      ...base,
      activities: [activity({ externalId: "1" })],
      workoutsByDate: { "2026-12-18": [workout({ id: "a" }), workout({ id: "b" })] },
      matchActivity: (_activity, workouts) => workouts.at(-1),
    });
    expect(plan.create[0].log.plannedWorkoutId).toBe("b");
  });

  it("uses the athlete id it is given on every log", () => {
    const plan = planImport({ ...base, athleteId: "jo-park", activities: [activity({ externalId: "1" }), activity({ externalId: "2" })] });
    expect(plan.create.every((c) => c.log.athleteId === "jo-park")).toBe(true);
  });

  it("returns an empty plan for no activities", () => {
    expect(planImport({ ...base, activities: [] })).toEqual({ create: [], skipped: [] });
  });
});
