// Run logs: creating, editing and resetting them (FR-009, FR-016, FR-017). Pure. The rules here decide what
// the adapters and the in-memory port write, so both behave the same.
import type { DateKey } from "@milesstill/shared";
import { matchActivityToWorkout, type MatchResult } from "./matching";
import {
  dominantZone,
  isValidMetrics,
  type Feeling,
  type HeartRateZone,
  type ImportedActivity,
  type LogOriginal,
  type PlannedWorkout,
  type MatchSource,
  type RunLog,
} from "./records";

/** What the athlete enters for a new manual log. */
export type CreateLogInput = {
  athleteId: string;
  date: DateKey;
  plannedWorkoutId?: string;
  matchedBy?: MatchSource;
  distanceMetres: number;
  durationSeconds: number;
  zone?: HeartRateZone;
  feeling?: Feeling;
  comment?: string;
};

/**
 * A change to an existing log. A field left out is unchanged. `null` clears an optional field.
 * `original` cannot be patched: it is kept by `editRunLog`.
 */
export type LogPatch = {
  distanceMetres?: number;
  durationSeconds?: number;
  zone?: HeartRateZone | null;
  feeling?: Feeling | null;
  comment?: string | null;
  plannedWorkoutId?: string | null;
  matchedBy?: MatchSource;
};

/** A manual log from the athlete's input. `id` is the key the database (or the caller) gave it. */
export function newRunLog(input: CreateLogInput, id: string, now: number): RunLog {
  const log: RunLog = {
    id,
    athleteId: input.athleteId,
    date: input.date,
    source: "manual",
    distanceMetres: input.distanceMetres,
    durationSeconds: input.durationSeconds,
    createdAt: now,
    updatedAt: now,
  };
  if (input.plannedWorkoutId) log.plannedWorkoutId = input.plannedWorkoutId;
  if (input.matchedBy) log.matchedBy = input.matchedBy;
  if (input.zone !== undefined) log.zone = input.zone;
  if (input.feeling !== undefined) log.feeling = input.feeling;
  const comment = input.comment?.trim();
  if (comment) log.comment = comment;
  if (!isValidMetrics(log)) throw new RangeError("Distance and duration must be finite and not negative.");
  return log;
}

/**
 * Apply an edit. An imported log that has no `original` yet gets one from its values before the edit, so a
 * correction can always be undone (FR-017). An existing `original` is never changed.
 */
export function editRunLog(log: RunLog, patch: LogPatch, now: number): RunLog {
  const next: RunLog = { ...log, updatedAt: now };
  if (log.source === "garmin" && !log.original) next.original = originalOf(log);

  const target = next as Partial<RunLog>;
  const apply = <K extends keyof LogPatch & keyof RunLog>(key: K) => {
    const value = patch[key];
    if (value === undefined) return;
    if (value === null) delete target[key];
    else (target as Record<string, unknown>)[key] = value;
  };
  apply("distanceMetres");
  apply("durationSeconds");
  apply("zone");
  apply("feeling");
  apply("comment");
  apply("plannedWorkoutId");
  apply("matchedBy");

  if (!isValidMetrics(next)) throw new RangeError("Distance and duration must be finite and not negative.");
  return next;
}

/** The patch that puts an imported log's values back to what was imported. Null when there is nothing to reset to. */
export function resetPatch(log: RunLog): LogPatch | null {
  if (!log.original) return null;
  return {
    distanceMetres: log.original.distanceMetres,
    durationSeconds: log.original.durationSeconds,
    zone: log.original.zone ?? null,
  };
}

/** Has an imported log's distance, time or zone been changed from what was imported? */
export function isEdited(log: RunLog): boolean {
  if (!log.original) return false;
  return (
    log.distanceMetres !== log.original.distanceMetres ||
    log.durationSeconds !== log.original.durationSeconds ||
    log.zone !== log.original.zone
  );
}

/**
 * The log for an activity the import has seen. A new activity becomes a Garmin log with its values as the
 * original. For a log that exists: `original` is kept; the values follow the import only while the athlete
 * has not edited them; the match is recomputed unless the athlete chose it (matching.ts); comment and feeling are kept.
 */
export function applyImport(
  existing: RunLog | undefined,
  input: { athleteId: string; id: string; activity: ImportedActivity; workouts: readonly PlannedWorkout[]; now: number },
): RunLog {
  const { activity, now } = input;
  const zone = dominantZone(activity.zoneSeconds);
  const imported = { distanceMetres: activity.distanceMetres, durationSeconds: activity.durationSeconds, zone };
  const match: MatchResult = matchActivityToWorkout(activity, input.workouts, existing);

  if (!existing) {
    const original: LogOriginal = { ...imported, startTime: activity.startTime };
    const log: RunLog = {
      id: input.id,
      athleteId: input.athleteId,
      date: activity.date,
      source: "garmin",
      distanceMetres: imported.distanceMetres,
      durationSeconds: imported.durationSeconds,
      externalId: activity.externalId,
      original,
      matchedBy: match.matchedBy,
      createdAt: now,
      updatedAt: now,
    };
    if (imported.zone !== undefined) log.zone = imported.zone;
    if (match.plannedWorkoutId) log.plannedWorkoutId = match.plannedWorkoutId;
    return log;
  }

  // An unedited log follows the import, so its original is refreshed too; otherwise a revised run would read as edited.
  // An edited log keeps the original it was edited from.
  const edited = isEdited(existing);
  const original = edited && existing.original ? existing.original : { ...imported, startTime: activity.startTime };
  const next: RunLog = {
    ...existing,
    original,
    distanceMetres: edited ? existing.distanceMetres : imported.distanceMetres,
    durationSeconds: edited ? existing.durationSeconds : imported.durationSeconds,
    matchedBy: match.matchedBy,
    updatedAt: now,
  };
  const nextZone = edited ? existing.zone : imported.zone;
  if (nextZone === undefined) delete next.zone;
  else next.zone = nextZone;
  if (match.plannedWorkoutId) next.plannedWorkoutId = match.plannedWorkoutId;
  else delete next.plannedWorkoutId;
  return next;
}

/**
 * A run the athlete logged by hand, taken over by the Garmin activity that is the same run (D-118). It becomes a Garmin log:
 * it gets the activity's id and its figures as `original`, so the athlete can reset to them. The athlete's own figures stay, so
 * a run that differs from Garmin shows as edited. Their notes, their comment and the workout they chose stay too.
 */
export function linkManualLog(
  manual: RunLog,
  input: { activity: ImportedActivity; workouts: readonly PlannedWorkout[]; now: number },
): RunLog {
  const { activity } = input;
  const zone = dominantZone(activity.zoneSeconds);
  const original: LogOriginal = { distanceMetres: activity.distanceMetres, durationSeconds: activity.durationSeconds, startTime: activity.startTime };
  if (zone !== undefined) original.zone = zone;
  const match: MatchResult = matchActivityToWorkout(activity, input.workouts, manual);
  const next: RunLog = {
    ...manual,
    source: "garmin",
    externalId: activity.externalId,
    original,
    matchedBy: match.matchedBy,
    updatedAt: input.now,
  };
  if (match.plannedWorkoutId) next.plannedWorkoutId = match.plannedWorkoutId;
  else delete next.plannedWorkoutId;
  return next;
}

function originalOf(log: RunLog): LogOriginal {
  const original: LogOriginal = { distanceMetres: log.distanceMetres, durationSeconds: log.durationSeconds };
  if (log.zone !== undefined) original.zone = log.zone;
  return original;
}
