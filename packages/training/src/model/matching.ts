// Matching an activity to a planned run (FR-016). Pure. The garmin package calls this when it imports.
//
// The rule: a run matches the planned run on the same calendar day. Rest workouts are not runs. When
// several runs are planned that day, the one with the closest distance wins. An athlete's own choice
// always wins over the rule: an existing log matched by the athlete keeps its match on re-import.
import { isRunWorkout, type ImportedActivity, type MatchSource, type PlannedWorkout, type RunLog } from "./records";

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
    (workout) => workout.date === activity.date && isRunWorkout(workout),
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

/** How far a manual run's distance may be from an activity's, as a share of the activity's, to be taken as the same run. */
export const SAME_RUN_DISTANCE_TOLERANCE = 0.3;

/**
 * The run the athlete logged by hand that a new Garmin activity is the same run as, if there is one (D-118). Garmin is the
 * record, so the activity should take over the manual run, not sit beside it and count twice. `candidates` are the manual
 * runs on the activity's day that no other activity has taken.
 *
 * - A manual run for the planned workout the activity matches is the same run, whatever its distance: a workout is done once.
 * - Otherwise a single manual run, when the activity is the only one that day and its distance is about the same.
 *
 * Two runs on one day, or a manual run of a different length, are left as two runs.
 */
export function findManualMatch<T extends { log: Pick<RunLog, "plannedWorkoutId" | "distanceMetres"> }>(
  activity: Pick<ImportedActivity, "date" | "distanceMetres">,
  workouts: readonly PlannedWorkout[],
  candidates: readonly T[],
  activitiesThatDay: number,
): T | undefined {
  if (candidates.length === 0) return undefined;
  const closest = (list: readonly T[]) => list.reduce((best, c) => (gap(c, activity) < gap(best, activity) ? c : best));
  const planned = matchActivityToWorkout(activity, workouts).plannedWorkoutId;
  if (planned) {
    const same = candidates.filter((c) => c.log.plannedWorkoutId === planned);
    if (same.length > 0) return closest(same);
  }
  if (candidates.length === 1 && activitiesThatDay === 1) {
    const [only] = candidates;
    if (gap(only, activity) <= SAME_RUN_DISTANCE_TOLERANCE * activity.distanceMetres) return only;
  }
  return undefined;
}

function gap(candidate: { log: Pick<RunLog, "distanceMetres"> }, activity: Pick<ImportedActivity, "distanceMetres">): number {
  return Math.abs(candidate.log.distanceMetres - activity.distanceMetres);
}

function gapTo(workout: PlannedWorkout, distanceMetres: number): number {
  return workout.distanceMetres === undefined ? Number.POSITIVE_INFINITY : Math.abs(workout.distanceMetres - distanceMetres);
}
