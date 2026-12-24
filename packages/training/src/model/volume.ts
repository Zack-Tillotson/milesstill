// Volume, adherence and the progress summary (FR-010, FR-018). Pure. A planned run counts as done when a
// log exists on its date (the date rule of FR-016). Rest and strength workouts are not runs (D-123).
import type { DateKey } from "@milesstill/shared";
import { isRunWorkout, type PlannedWorkout, type RunLog } from "./records";
import { inRange, weekRange, weekStartOf } from "./week";

export type WeekVolume = {
  weekStart: DateKey;
  plannedMetres: number;
  actualMetres: number;
  plannedRuns: number;
  completedRuns: number;
};

export type ProgressSummary = {
  thisWeekMetres: number;
  thisWeekPlannedRuns: number;
  thisWeekCompletedRuns: number;
  /** Share of runs due so far that were done, rounded. Null when no run was due yet. */
  adherencePercent: number | null;
  longestRunMetres: number;
};

const isRun = isRunWorkout;

/** The planned runs (not rest) that have a log on their date. */
function completedRunsIn(workouts: readonly PlannedWorkout[], logs: readonly RunLog[]) {
  const logged = new Set(logs.map((log) => log.date));
  return workouts.filter((workout) => isRun(workout) && logged.has(workout.date));
}

/** Weekly planned and actual distance, and runs planned and done, for each week start given. */
export function weeklyVolume(
  weekStarts: readonly DateKey[],
  workouts: readonly PlannedWorkout[],
  logs: readonly RunLog[],
): WeekVolume[] {
  return weekStarts.map((weekStart) => {
    const range = weekRange(weekStart);
    const weekWorkouts = workouts.filter((workout) => inRange(workout.date, range) && isRun(workout));
    const weekLogs = logs.filter((log) => inRange(log.date, range));
    return {
      weekStart,
      plannedMetres: weekWorkouts.reduce((sum, workout) => sum + (workout.distanceMetres ?? 0), 0),
      actualMetres: weekLogs.reduce((sum, log) => sum + log.distanceMetres, 0),
      plannedRuns: weekWorkouts.length,
      completedRuns: completedRunsIn(weekWorkouts, weekLogs).length,
    };
  });
}

/** Share of the runs due by `today` (dated on or before it) that have a log. Null when none are due. */
export function adherencePercent(workouts: readonly PlannedWorkout[], logs: readonly RunLog[], today: DateKey): number | null {
  const due = workouts.filter((workout) => isRun(workout) && workout.date <= today);
  if (due.length === 0) return null;
  const done = completedRunsIn(due, logs).length;
  return Math.round((done / due.length) * 100);
}

/** The figures on the progress page's summary row. The inputs should already cover the period shown. */
export function progressSummary(workouts: readonly PlannedWorkout[], logs: readonly RunLog[], today: DateKey): ProgressSummary {
  const [current] = weeklyVolume([weekStartOf(today)], workouts, logs);
  return {
    thisWeekMetres: current.actualMetres,
    thisWeekPlannedRuns: current.plannedRuns,
    thisWeekCompletedRuns: current.completedRuns,
    adherencePercent: adherencePercent(workouts, logs, today),
    longestRunMetres: logs.reduce((longest, log) => Math.max(longest, log.distanceMetres), 0),
  };
}
