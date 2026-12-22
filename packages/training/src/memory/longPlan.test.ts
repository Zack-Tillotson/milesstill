import { describe, expect, it } from "vitest";
import { addDays } from "@milesstill/shared";
import { LONG_PLAN_POSITIONS, LONG_PLAN_WEEKS, longPlanSeed } from "./longPlan";

const today = "2026-12-21";

describe("the long plan seed", () => {
  for (const [name, position] of Object.entries(LONG_PLAN_POSITIONS)) {
    it(`covers ${LONG_PLAN_WEEKS} weeks, with today ${name} in it`, () => {
      const [plan] = longPlanSeed(position, today, 0).plans ?? [];
      expect(plan.startDate).toBe(addDays(today, -(position.weeksIn * 7 + position.daysIn)));
      expect(plan.endDate).toBe(addDays(plan.startDate, LONG_PLAN_WEEKS * 7 - 1));
      expect(plan.startDate <= today && today <= plan.endDate).toBe(true);
    });
  }

  it("logs only runs before today, and leaves some planned runs unlogged", () => {
    const seed = longPlanSeed(LONG_PLAN_POSITIONS.middle, today, 0);
    const workouts = seed.workouts ?? [];
    const logs = seed.logs ?? [];
    expect(logs.every((log) => log.date < today)).toBe(true);
    const pastRuns = workouts.filter((w) => w.type !== "rest" && w.date < today);
    expect(logs.length).toBeLessThan(pastRuns.length);
  });

  it("includes cross-training with no distance, logged with none", () => {
    const seed = longPlanSeed(LONG_PLAN_POSITIONS.nearEnd, today, 0);
    const cross = (seed.workouts ?? []).filter((w) => w.type === "cross");
    expect(cross.length).toBeGreaterThan(0);
    expect(cross.every((w) => w.distanceMetres === undefined && w.durationSeconds !== undefined)).toBe(true);
    const crossLogs = (seed.logs ?? []).filter((log) => cross.some((w) => w.id === log.plannedWorkoutId));
    expect(crossLogs.every((log) => log.distanceMetres === 0)).toBe(true);
  });

  it("ends with a Garmin import", () => {
    const seed = longPlanSeed(LONG_PLAN_POSITIONS.nearEnd, today, 0);
    const last = [...(seed.logs ?? [])].sort((a, b) => a.date.localeCompare(b.date)).at(-1);
    expect(last?.source).toBe("garmin");
  });
});
