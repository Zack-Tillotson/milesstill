// Matching an activity to a planned run (FR-016). Pure. The garmin package calls this when it imports.
//
// The rule: a run matches the planned run on the same calendar day. Rest workouts are not runs. When
// several runs are planned that day, the one with the closest distance wins. An athlete's own choice
// always wins over the rule: an existing log matched by the athlete keeps its match on re-import.
import type { ImportedActivity, MatchSource, PlannedWorkout, RunLog } from "./records";

export type MatchResult = {
  /** Undefined when the run is unplanned. */
  plannedWorkoutId?: string;
  matchedBy: MatchSource;
};

export function matchActivityToWorkout(
  activity: Pick<ImportedActivity, "date" | "distanceMetres">,
  workouts: readonly PlannedWorkout[],
  existing?: Pick<RunLog, "matchedBy" | "plannedWorkoutId">,
): MatchResult {
  if (existing?.matchedBy === "athlete") {
    return existing.plannedWorkoutId
      ? { plannedWorkoutId: existing.plannedWorkoutId, matchedBy: "athlete" }
      : { matchedBy: "athlete" };
  }

  const candidates = workouts.filter(
    (workout) => workout.date === activity.date && workout.type !== "rest",
  );
  if (candidates.length === 0) return { matchedBy: "auto" };

  let best = candidates[0];
  let bestGap = gapTo(best, activity.distanceMetres);
  for (const workout of candidates.slice(1)) {
    const gap = gapTo(workout, activity.distanceMetres);
    if (gap < bestGap) {
      best = workout;
      bestGap = gap;
    }
  }
  return { plannedWorkoutId: best.id, matchedBy: "auto" };
}

function gapTo(workout: PlannedWorkout, distanceMetres: number): number {
  return workout.distanceMetres === undefined ? Number.POSITIVE_INFINITY : Math.abs(workout.distanceMetres - distanceMetres);
}
