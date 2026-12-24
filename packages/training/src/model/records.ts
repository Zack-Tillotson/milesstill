// Training records (HLD sections 9.1 and 9.2). Plain JSON-safe types.
// Distances are meters, durations are seconds, timestamps are epoch milliseconds, dates are DateKeys.
import type { DateKey } from "@milesstill/shared";
import { isDateKey } from "@milesstill/shared";

/** `plans/{athleteId}/{planId}`. Written when a plan is assigned. Templates are deferred (D-075). */
export type Plan = {
  id: string;
  athleteId: string;
  coachId: string;
  name: string;
  description?: string;
  startDate: DateKey;
  endDate: DateKey;
  createdAt: number;
  updatedAt: number;
};

/** `planDrafts/{coachId}/{planId}`. A coach's unassigned plan, visible to that coach only (the athlete never sees a draft). */
export type PlanDraft = {
  plan: Plan;
  /** Keyed by workout id. Copied to `workouts/{athleteId}/{date}/{id}` when the plan is assigned. */
  workouts: Record<string, PlannedWorkout>;
};

/**
 * Planned workout kinds. `strength` is a session with no distance: it is kept apart from runs (D-123), so it never
 * matches a run, marks a run done, or counts toward run volume.
 */
export const WORKOUT_TYPES = ["easy", "long", "tempo", "intervals", "recovery", "race", "rest", "cross", "strength"] as const;
export type WorkoutType = (typeof WORKOUT_TYPES)[number];

/** A planned workout the athlete runs. Rest and strength are not runs: they never match a run or count in run volume. */
export function isRunWorkout(workout: { type: WorkoutType }): boolean {
  return workout.type !== "rest" && workout.type !== "strength";
}

export function isWorkoutType(value: unknown): value is WorkoutType {
  return typeof value === "string" && (WORKOUT_TYPES as readonly string[]).includes(value);
}

/** Garmin's five heart-rate zones (FR-009, OQ-21). */
export const HEART_RATE_ZONES = [1, 2, 3, 4, 5] as const;
export type HeartRateZone = (typeof HEART_RATE_ZONES)[number];

export function isHeartRateZone(value: unknown): value is HeartRateZone {
  return typeof value === "number" && (HEART_RATE_ZONES as readonly number[]).includes(value);
}

/** The athlete's feeling after a run, 1 (very poor) to 10 (excellent) (FR-009). */
export type Feeling = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10;

export function isFeeling(value: unknown): value is Feeling {
  return typeof value === "number" && Number.isInteger(value) && value >= 1 && value <= 10;
}

/** `workouts/{athleteId}/{date}/{workoutId}`. Keyed by date so a range is one ordered read. */
export type PlannedWorkout = {
  id: string;
  planId: string;
  athleteId: string;
  date: DateKey;
  title: string;
  type: WorkoutType;
  distanceMetres?: number;
  durationSeconds?: number;
  zone?: HeartRateZone;
  notes?: string;
};

/** How a log came to exist. Garmin logs are written by the import function, never by the athlete. */
export const LOG_SOURCES = ["manual", "garmin"] as const;
export type LogSource = (typeof LOG_SOURCES)[number];

export function isLogSource(value: unknown): value is LogSource {
  return typeof value === "string" && (LOG_SOURCES as readonly string[]).includes(value);
}

/**
 * A strength session (D-123, FR-025). Kept apart from runs: it has no distance, no pace, and it never completes a run.
 * `strengthSessions/{athleteId}/{date}/{sessionId}`. Manual sessions are written by the athlete, Garmin ones by functions.
 */
export type StrengthSession = {
  id: string;
  athleteId: string;
  date: DateKey;
  source: LogSource;
  name?: string;
  durationSeconds: number;
  zone?: HeartRateZone;
  averageHeartRate?: number;
  maxHeartRate?: number;
  calories?: number;
  totalSets?: number;
  totalReps?: number;
  /** The Garmin activity id, for imported sessions. A repeated import updates the same session. */
  externalId?: string;
  /** The Garmin activity type key the session came from (for example strength_training). Kept so it can be checked. */
  activityTypeKey?: string;
  createdAt: number;
  updatedAt: number;
};

/** Auto matching by date (FR-016), or set by the athlete. An athlete's choice is never overwritten by a re-import. */
export const MATCH_SOURCES = ["auto", "athlete"] as const;
export type MatchSource = (typeof MATCH_SOURCES)[number];

/** The values as they were imported. Kept on an edited import so a correction can be undone (FR-017). */
export type LogOriginal = {
  distanceMetres: number;
  durationSeconds: number;
  zone?: HeartRateZone;
  startTime?: number;
};

/** `logs/{athleteId}/{date}/{logId}`. Manual and imported runs share one shape. */
export type RunLog = {
  id: string;
  athleteId: string;
  date: DateKey;
  source: LogSource;
  plannedWorkoutId?: string;
  distanceMetres: number;
  durationSeconds: number;
  zone?: HeartRateZone;
  feeling?: Feeling;
  comment?: string;
  original?: LogOriginal;
  /** The Garmin activity id, for imported logs. A repeated import updates the same log (FR-015). */
  externalId?: string;
  matchedBy?: MatchSource;
  createdAt: number;
  updatedAt: number;
};

/**
 * An activity as an activity source returns it, already converted to the app's units. Garmin implements
 * the port below (ADR-004). Other sources (Developer Program, uploaded files) can implement it later.
 */
export type ImportedActivity = {
  externalId: string;
  /** Start time, epoch milliseconds. */
  startTime: number;
  /** The local calendar day the activity started, used for matching (FR-016). */
  date: DateKey;
  name?: string;
  distanceMetres: number;
  durationSeconds: number;
  /** Seconds spent in each heart-rate zone, zone 1 first. Gives the intensity (FR-015). */
  zoneSeconds?: [number, number, number, number, number];
};

/** A Garmin strength session as an activity source returns it, in the app's units (D-123). No distance. */
export type ImportedStrengthSession = {
  externalId: string;
  startTime: number;
  date: DateKey;
  name?: string;
  durationSeconds: number;
  zone?: HeartRateZone;
  averageHeartRate?: number;
  maxHeartRate?: number;
  calories?: number;
  totalSets?: number;
  totalReps?: number;
  activityTypeKey?: string;
};

export type DateRange = { from: DateKey; to: DateKey };

/** The port that imports activities. Implemented by `packages/garmin`; the import function calls it. */
export interface ActivitySource {
  listActivities(range: DateRange): Promise<ImportedActivity[]>;
  /** Strength sessions in the range (D-123). Separate from runs, so they never match or count as one. */
  listStrengthSessions(range: DateRange): Promise<ImportedStrengthSession[]>;
}

/** A plan's dates are real calendar days and the end is not before the start. */
export function isValidPlanRange(startDate: unknown, endDate: unknown): boolean {
  return isDateKey(startDate) && isDateKey(endDate) && startDate <= endDate;
}

/** Distance and duration must be finite and not negative. */
export function isValidMetrics(metrics: { distanceMetres: number; durationSeconds: number }): boolean {
  const { distanceMetres, durationSeconds } = metrics;
  return Number.isFinite(distanceMetres) && distanceMetres >= 0 && Number.isFinite(durationSeconds) && durationSeconds >= 0;
}

/**
 * The zone an activity spent the most time in, or undefined when there is no zone data. A tie goes to
 * the lower zone. Expects five values, zone 1 first.
 */
export function dominantZone(zoneSeconds: readonly number[] | undefined): HeartRateZone | undefined {
  if (!zoneSeconds || zoneSeconds.length !== HEART_RATE_ZONES.length) return undefined;
  let best = -1;
  let bestSeconds = 0;
  zoneSeconds.forEach((seconds, index) => {
    if (Number.isFinite(seconds) && seconds > bestSeconds) {
      best = index;
      bestSeconds = seconds;
    }
  });
  return best === -1 ? undefined : HEART_RATE_ZONES[best];
}
