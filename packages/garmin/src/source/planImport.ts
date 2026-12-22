// Decides what an import run writes. Pure: it reads the activities and the database's state (the ids already
// imported, and the planned workouts by date) and returns the new logs. It writes nothing. The import function
// does the writes, and assigns the ids and timestamps (RunLog's id, createdAt, updatedAt).
import { type PlannedWorkout, type RunLog, dominantZone } from "@milesstill/training/model";
import type { DateKey } from "@milesstill/shared";
import type { GarminImportedActivity } from "./convert";

/** A new log, before the import function adds its id and timestamps. */
export type RunLogInput = Omit<RunLog, "id" | "createdAt" | "updatedAt">;

export type PlanImportInput = {
  /** The athlete whose logs these are. */
  athleteId: string;
  activities: readonly GarminImportedActivity[];
  /** The Garmin activity ids that already have a log for this athlete. Read from `logs/{athleteId}`. */
  existingExternalIds: ReadonlySet<string>;
  /** The athlete's planned workouts, keyed by date. A day with no plan is absent or empty. */
  workoutsByDate: Readonly<Record<DateKey, readonly PlannedWorkout[]>>;
  /**
   * Chooses the planned workout for an activity (FR-016). Defaults to the first running workout on the same day.
   * Pass training's matchActivityToWorkout here once training exports it.
   */
  matchActivity?: (activity: GarminImportedActivity, workoutsOnDay: readonly PlannedWorkout[]) => PlannedWorkout | undefined;
};

export type PlannedImport = {
  externalId: string;
  log: RunLogInput;
};

export type ImportPlan = {
  /** New logs to write. */
  create: PlannedImport[];
  /** Activities not written, and why. Useful for the import's own logging. Never contains a duplicate externalId. */
  skipped: { externalId: string; reason: "already-imported" | "duplicate-in-batch" }[];
};

/** The first planned workout on the day that is a run. Rest and cross-training are not runs. */
export function matchByDay(_activity: GarminImportedActivity, workoutsOnDay: readonly PlannedWorkout[]): PlannedWorkout | undefined {
  return workoutsOnDay.find((workout) => workout.type !== "rest" && workout.type !== "cross");
}

export function planImport(input: PlanImportInput): ImportPlan {
  const match = input.matchActivity ?? matchByDay;
  const seen = new Set<string>();
  const plan: ImportPlan = { create: [], skipped: [] };

  for (const activity of input.activities) {
    if (input.existingExternalIds.has(activity.externalId)) {
      plan.skipped.push({ externalId: activity.externalId, reason: "already-imported" });
      continue;
    }
    if (seen.has(activity.externalId)) {
      plan.skipped.push({ externalId: activity.externalId, reason: "duplicate-in-batch" });
      continue;
    }
    seen.add(activity.externalId);

    const workoutsOnDay = input.workoutsByDate[activity.date] ?? [];
    const workout = match(activity, workoutsOnDay);
    const zone = activity.zone ?? dominantZone(activity.zoneSeconds);

    // Optional fields are left out, not set to undefined: Realtime Database rejects undefined values.
    const log: RunLogInput = {
      athleteId: input.athleteId,
      date: activity.date,
      source: "garmin",
      distanceMetres: activity.distanceMetres,
      durationSeconds: activity.durationSeconds,
      externalId: activity.externalId,
      ...(zone ? { zone } : {}),
      ...(workout ? { plannedWorkoutId: workout.id, matchedBy: "auto" as const } : {}),
    };
    plan.create.push({ externalId: activity.externalId, log });
  }

  return plan;
}
