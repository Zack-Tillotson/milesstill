// What one import run writes to `logs/{athleteId}` (HLD 10.3 step 4, FR-015 to FR-017). Pure: the caller reads
// the logs, the workouts and the activities, and writes what this returns. Nothing here touches the database.
//
// - A new activity (not yet a log) becomes a Garmin log. `planImport` says which activities are new. Its own
//   log shape is not written: `applyImport` is the rule for what is written, and it adds `original`.
// - A known activity updates its existing log through `applyImport`: the athlete's edits and manual match stay,
//   the automatic match is recomputed, and `original` is never overwritten. A log that changes nothing is not written.
import { applyImport, type PlannedWorkout, type RunLog } from "@milestill/training/model";
import { logPath } from "@milestill/firebase/paths";
import type { DateKey } from "@milestill/shared";
import { planImport, type GarminImportedActivity } from "@milestill/garmin/source";

/** A log already in the database for an activity the import has seen before. */
export type KnownLog = { id: string; date: DateKey; log: RunLog };

export type ImportWritePlan = {
  /** Database path to log value. Keys are full paths, ready for one multi-location update. */
  writes: Record<string, RunLog>;
  /** The logs this run adds, in the order of the activities. */
  created: RunLog[];
  /** How many existing logs change. */
  updated: number;
};

export function planImportWrites(input: {
  athleteId: string;
  activities: readonly GarminImportedActivity[];
  known: ReadonlyMap<string, KnownLog>;
  workoutsByDate: Readonly<Record<DateKey, readonly PlannedWorkout[]>>;
  now: number;
  newId: () => string;
}): ImportWritePlan {
  const { athleteId, known, workoutsByDate, now } = input;
  // One entry per activity id: a repeat inside the batch is dropped here, before planImport sees the list.
  const firstById = new Map<string, GarminImportedActivity>();
  for (const activity of input.activities) if (!firstById.has(activity.externalId)) firstById.set(activity.externalId, activity);
  const unique = [...firstById.values()];

  const plan = planImport({ athleteId, activities: unique, existingExternalIds: new Set(known.keys()), workoutsByDate });
  const newIds = new Set(plan.create.map((entry) => entry.externalId));

  const writes: Record<string, RunLog> = {};
  const created: RunLog[] = [];
  let updated = 0;

  for (const activity of unique) {
    const workouts = workoutsByDate[activity.date] ?? [];
    const existing = known.get(activity.externalId);
    if (existing) {
      const next = applyImport(existing.log, { athleteId, id: existing.id, activity, workouts, now });
      if (!sameLog(existing.log, next)) {
        writes[logPath(athleteId, existing.date, existing.id)] = next;
        updated++;
      }
      continue;
    }
    if (!newIds.has(activity.externalId)) continue;
    const id = input.newId();
    const log = applyImport(undefined, { athleteId, id, activity, workouts, now });
    writes[logPath(athleteId, log.date, id)] = log;
    created.push(log);
  }

  return { writes, created, updated };
}

/** Equal in every field except `updatedAt`. Missing and undefined count as the same. */
export function sameLog(a: RunLog, b: RunLog): boolean {
  return sameValue(withoutUpdatedAt(a), withoutUpdatedAt(b));
}

function withoutUpdatedAt(log: RunLog): Record<string, unknown> {
  const { updatedAt: _ignored, ...rest } = log;
  return rest;
}

function sameValue(a: unknown, b: unknown): boolean {
  if (a === b) return true;
  if (Array.isArray(a) || Array.isArray(b)) {
    if (!Array.isArray(a) || !Array.isArray(b) || a.length !== b.length) return false;
    return a.every((entry, index) => sameValue(entry, b[index]));
  }
  if (a !== null && b !== null && typeof a === "object" && typeof b === "object") {
    const keys = new Set([...Object.keys(a), ...Object.keys(b)]);
    for (const key of keys) {
      if (!sameValue((a as Record<string, unknown>)[key], (b as Record<string, unknown>)[key])) return false;
    }
    return true;
  }
  return false;
}
