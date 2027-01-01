// The plan's progress, from its planned workouts and the runs logged against it. Pure: no clock reads, so the caller
// passes today. Used by the runner's progress graph and calendar, and by the planned-only view of a plan.
import type { DateKey } from "@milesstill/shared";
import { isRunWorkout, type DateRange, type WorkoutType } from "./records";
import { inclusiveDays, planWeeks } from "./planGrid";
import { weekStartOf } from "./week";

/** A planned workout as the progress views need it. A plan being edited passes its workouts in this shape too. */
export type PlanWorkoutLike = { date: DateKey; type: WorkoutType; distanceMetres?: number | null };

/** A run logged on a day. Feeling is 1 to 10, when it was given. */
export type ProgressLog = { date: DateKey; distanceMetres: number; feeling?: number | null };

/** A point on the graph: `day` counts days from the start of the plan (the end of day 1 is day 1). */
export type ProgressPoint = { day: number; meters: number };

export type ProgressSeries = {
  /** The length of the plan in days. */
  totalDays: number;
  /** The plan's length in weeks, rounded up. The x axis runs from 0 to this. */
  totalWeeks: number;
  /** The planned distance, growing over the whole plan. */
  planned: ProgressPoint[];
  /** The completed distance, from the start up to today. Null when there is no actual progress to show (no runs yet, or a plan that has not started). */
  actual: ProgressPoint[] | null;
  plannedMetres: number;
  actualMetres: number;
};

export type PlanWeekRow = {
  weekStart: DateKey;
  /** The first and last day of the week that fall inside the plan. */
  firstDay: DateKey;
  lastDay: DateKey;
  /** Planned workouts that are not rest days. */
  planned: number;
  /** Planned workouts with a run logged on their day, counted at most once per planned workout. */
  completed: number;
  plannedMetres: number;
  actualMetres: number;
  /** How many runs in the week gave a feeling, and their average on 1 to 10 (null when none did). */
  feelingCount: number;
  averageFeeling: number | null;
  /** True for the week that contains today. */
  current: boolean;
};

function dayIndex(range: DateRange, date: DateKey): number {
  return inclusiveDays(range.from, date) - 1;
}

/** Days from the plan's start to `today`, clamped to the plan: -1 before it starts, the last day after it ends. */
function elapsedDays(range: DateRange, totalDays: number, today: DateKey): number {
  if (today < range.from) return -1;
  if (today >= range.to) return totalDays - 1;
  return dayIndex(range, today);
}

/** The cumulative graph of planned and completed distance over the plan's days. */
export function progressSeries(range: DateRange, workouts: readonly PlanWorkoutLike[], logs: readonly ProgressLog[], today: DateKey): ProgressSeries {
  const totalDays = inclusiveDays(range.from, range.to);
  const totalWeeks = Math.ceil(totalDays / 7);

  const plannedByDay = new Array<number>(totalDays).fill(0);
  for (const workout of workouts) {
    if (workout.date < range.from || workout.date > range.to) continue;
    plannedByDay[dayIndex(range, workout.date)] += Math.max(0, workout.distanceMetres ?? 0);
  }

  const actualByDay = new Array<number>(totalDays).fill(0);
  let loggedAny = false;
  for (const log of logs) {
    if (log.date < range.from || log.date > range.to) continue;
    loggedAny = true;
    actualByDay[dayIndex(range, log.date)] += Math.max(0, log.distanceMetres);
  }

  const planned: ProgressPoint[] = [{ day: 0, meters: 0 }];
  let runningPlanned = 0;
  for (let day = 0; day < totalDays; day += 1) {
    runningPlanned += plannedByDay[day];
    planned.push({ day: day + 1, meters: runningPlanned });
  }

  const elapsed = elapsedDays(range, totalDays, today);
  let actual: ProgressPoint[] | null = null;
  let actualMetres = 0;
  if (elapsed >= 0) {
    actual = [{ day: 0, meters: 0 }];
    let runningActual = 0;
    for (let day = 0; day <= elapsed; day += 1) {
      runningActual += actualByDay[day];
      actual.push({ day: day + 1, meters: runningActual });
    }
    actualMetres = runningActual;
    if (!loggedAny) actual = [{ day: 0, meters: 0 }];
  }

  return { totalDays, totalWeeks, planned, actual, plannedMetres: plannedByDay.reduce((sum, meters) => sum + meters, 0), actualMetres };
}

export type WeekRowsOptions = {
  /** Include the weeks after today, for planning ahead. The runner's calendar stops at this week. */
  includeFuture?: boolean;
  /**
   * The feeling for each day, from the athlete's notes and the logs (see notes.ts). Given, it replaces the logs'
   * own feelings, so a feeling written before the run is imported still counts.
   */
  feelingByDate?: ReadonlyMap<DateKey, number>;
};

/**
 * One row per week of the plan, latest first. By default the list runs from the week that contains today back to the
 * first week, and weeks after today are left out.
 */
export function planWeekRows(
  range: DateRange,
  workouts: readonly PlanWorkoutLike[],
  logs: readonly ProgressLog[],
  today: DateKey,
  options: WeekRowsOptions = {},
): PlanWeekRow[] {
  const currentWeek = weekStartOf(today);
  const rows: PlanWeekRow[] = [];
  for (const week of planWeeks(range)) {
    if (!options.includeFuture && week.weekStart > currentWeek) continue;
    const days = week.days.filter((day) => day.inPlan).map((day) => day.date);
    if (days.length === 0) continue;
    const inWeek = (date: DateKey) => days.includes(date);

    const weekWorkouts = workouts.filter((w) => inWeek(w.date));
    const weekLogs = logs.filter((l) => inWeek(l.date));
    let planned = 0;
    let completed = 0;
    for (const day of days) {
      const runs = weekWorkouts.filter((w) => w.date === day && isRunWorkout(w)).length;
      const done = weekLogs.filter((l) => l.date === day).length;
      planned += runs;
      completed += Math.min(runs, done);
    }

    const feelings = options.feelingByDate
      ? days.map((day) => options.feelingByDate?.get(day)).filter((f): f is number => typeof f === "number")
      : weekLogs.map((l) => l.feeling).filter((f): f is number => typeof f === "number");
    const averageFeeling = feelings.length > 0 ? Math.round((feelings.reduce((a, b) => a + b, 0) / feelings.length) * 10) / 10 : null;

    rows.push({
      weekStart: week.weekStart,
      firstDay: days[0],
      lastDay: days[days.length - 1],
      planned,
      completed,
      plannedMetres: weekWorkouts.reduce((sum, w) => sum + Math.max(0, w.distanceMetres ?? 0), 0),
      actualMetres: weekLogs.reduce((sum, l) => sum + Math.max(0, l.distanceMetres), 0),
      feelingCount: feelings.length,
      averageFeeling,
      current: week.weekStart === currentWeek,
    });
  }
  return rows.reverse();
}

/** The planned workouts in a week, not counting rest days, and the distance they add up to. Pure. */
export function weekPlanTotals(workouts: readonly PlanWorkoutLike[], days: readonly DateKey[]): { workouts: number; metres: number } {
  const inWeek = workouts.filter((w) => days.includes(w.date) && w.type !== "rest");
  return {
    workouts: inWeek.length,
    metres: inWeek.reduce((sum, w) => sum + Math.max(0, w.distanceMetres ?? 0), 0),
  };
}

