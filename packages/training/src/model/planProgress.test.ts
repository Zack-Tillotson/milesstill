import { describe, expect, it } from "vitest";
import type { DateRange } from "./records";
import { planWeekRows, progressSeries, weekPlanTotals, type PlanWorkoutLike, type ProgressLog } from "./planProgress";
import { weekDays } from "./week";

// A three-week plan from Monday 4 January 2027 to Sunday 24 January 2027.
const RANGE: DateRange = { from: "2027-01-04", to: "2027-01-24" };

const run = (date: string, km: number, type: PlanWorkoutLike["type"] = "easy"): PlanWorkoutLike => ({ date, type, distanceMetres: km * 1000 });
const log = (date: string, km: number, feeling?: number): ProgressLog => ({ date, distanceMetres: km * 1000, feeling: feeling ?? null });

describe("progressSeries", () => {
  it("runs the planned line over the whole plan, and the actual line only up to today", () => {
    const series = progressSeries(RANGE, [run("2027-01-04", 10), run("2027-01-11", 20)], [log("2027-01-04", 8)], "2027-01-06");
    expect(series.totalDays).toBe(21);
    expect(series.totalWeeks).toBe(3);
    expect(series.planned[series.planned.length - 1]).toEqual({ day: 21, meters: 30_000 });
    expect(series.actual).not.toBeNull();
    expect(series.actual?.[series.actual.length - 1]).toEqual({ day: 3, meters: 8_000 });
  });

  it("has no actual line before the plan starts", () => {
    expect(progressSeries(RANGE, [run("2027-01-04", 10)], [], "2026-12-30").actual).toBeNull();
  });

  it("runs the actual line to the end of the plan once it is over", () => {
    const series = progressSeries(RANGE, [run("2027-01-04", 10)], [log("2027-01-04", 10), log("2027-01-20", 5)], "2027-02-10");
    expect(series.actual?.[series.actual.length - 1]).toEqual({ day: 21, meters: 15_000 });
    expect(series.actualMetres).toBe(15_000);
  });

  it("ignores runs and workouts outside the plan", () => {
    const series = progressSeries(RANGE, [run("2026-12-31", 99), run("2027-01-04", 10)], [log("2027-02-01", 99)], "2027-01-10");
    expect(series.plannedMetres).toBe(10_000);
    expect(series.actualMetres).toBe(0);
  });

  it("gives a plan with no runs a flat completed line at zero", () => {
    expect(progressSeries(RANGE, [run("2027-01-04", 10)], [], "2027-01-06").actual).toEqual([{ day: 0, meters: 0 }]);
  });
});

describe("planWeekRows", () => {
  it("lists weeks from the current one back to the start, latest first", () => {
    const rows = planWeekRows(RANGE, [], [], "2027-01-13");
    expect(rows.map((r) => r.weekStart)).toEqual(["2027-01-11", "2027-01-04"]);
    expect(rows[0].current).toBe(true);
    expect(rows[1].current).toBe(false);
  });

  it("does not list weeks that have not started yet", () => {
    expect(planWeekRows(RANGE, [], [], "2027-01-05").map((r) => r.weekStart)).toEqual(["2027-01-04"]);
  });

  it("counts planned runs, leaving out rest days, and completed runs", () => {
    const workouts = [run("2027-01-04", 10), run("2027-01-06", 5), { date: "2027-01-05", type: "rest" as const }];
    const [row] = planWeekRows(RANGE, workouts, [log("2027-01-04", 9, 6)], "2027-01-13").filter((r) => r.weekStart === "2027-01-04");
    expect(row.planned).toBe(2);
    expect(row.completed).toBe(1);
    expect(row.plannedMetres).toBe(15_000);
    expect(row.actualMetres).toBe(9_000);
  });

  it("averages the feelings in a week, and says when there are none", () => {
    const logs = [log("2027-01-04", 5, 6), log("2027-01-05", 5, 8), log("2027-01-06", 5)];
    const rows = planWeekRows(RANGE, [], logs, "2027-01-06");
    expect(rows[0].feelingCount).toBe(2);
    expect(rows[0].averageFeeling).toBe(7);
    expect(planWeekRows(RANGE, [], [], "2027-01-06")[0].averageFeeling).toBeNull();
  });

  it("never completes more workouts on a day than were planned there", () => {
    const row = planWeekRows(RANGE, [run("2027-01-04", 5)], [log("2027-01-04", 5), log("2027-01-04", 2)], "2027-01-06")[0];
    expect(row.completed).toBe(1);
  });

  it("lists the weeks ahead as well when asked, for planning ahead", () => {
    const rows = planWeekRows(RANGE, [], [], "2027-01-05", { includeFuture: true });
    expect(rows.map((r) => r.weekStart)).toEqual(["2027-01-18", "2027-01-11", "2027-01-04"]);
    expect(rows[0].current).toBe(false);
  });

  it("counts a feeling written before the run is imported, once per day", () => {
    const feelingByDate = new Map([["2027-01-04", 8]]);
    const row = planWeekRows(RANGE, [], [], "2027-01-06", { feelingByDate })[0];
    expect(row.feelingCount).toBe(1);
    expect(row.averageFeeling).toBe(8);
  });
});

describe("strength workouts are not runs in the plan's progress (D-123)", () => {
  it("leaves a strength workout out of the planned distance and the completed count", () => {
    const lift: PlanWorkoutLike = { date: "2027-01-05", type: "strength" };
    const rows = planWeekRows(RANGE, [lift], [], "2027-01-12");
    expect(rows[0]).toMatchObject({ planned: 0, completed: 0 });
  });
});

describe("weekPlanTotals", () => {
  const week = weekDays("2027-01-04");

  it("counts the workouts in the week, not rest days, and adds up their distance", () => {
    const totals = weekPlanTotals([run("2027-01-04", 10), run("2027-01-06", 6), run("2027-01-07", 0, "rest"), run("2027-01-11", 20)], week);
    expect(totals).toEqual({ workouts: 2, metres: 16_000 });
  });

  it("is empty for a week with nothing planned", () => {
    expect(weekPlanTotals([run("2027-01-11", 20)], week)).toEqual({ workouts: 0, metres: 0 });
  });

  it("counts a workout with no distance, such as cross training", () => {
    expect(weekPlanTotals([{ date: "2027-01-05", type: "cross" }], week)).toEqual({ workouts: 1, metres: 0 });
  });
});
