// What one import run writes to `logs/{athleteId}` (HLD 10.3 step 4, FR-015 to FR-017). Pure: the caller reads
// the logs, the workouts and the activities, and writes what this returns. Nothing here touches the database.
//
// - A new activity (not yet a log) becomes a Garmin log. `planImport` says which activities are new. Its own
//   log shape is not written: `applyImport` is the rule for what is written, and it adds `original`.
// - A new activity that is the same run as one the athlete logged by hand takes that log over (D-118): it becomes a Garmin
//   log with the activity's figures as `original`, and keeps the athlete's figures, notes and workout. It is not a new run.
// - A known activity updates its existing log through `applyImport`: the athlete's edits and manual match stay,
//   the automatic match is recomputed, and `original` is never overwritten. A log that changes nothing is not written.
import { applyImport, findManualMatch, linkManualLog, type PlannedWorkout, type RunLog } from "@milesstill/training/model";
import { logPath } from "@milesstill/firebase/paths";
import type { DateKey } from "@milesstill/shared";
import { planImport, type GarminImportedActivity } from "@milesstill/garmin/source";

/** A log already in the database for an activity the import has seen before. */
export type KnownLog = { id: string; date: DateKey; log: RunLog };

export type ImportWritePlan = {
  /** Database path to log value. Keys are full paths, ready for one multi-location update. */
  writes: Record<string, RunLog>;
  /** The logs this run adds, in the order of the activities. */
  created: RunLog[];
  /** How many existing logs change, including manual logs a Garmin run took over. */
  updated: number;
  /** How many of the updates are manual logs taken over by a Garmin run. */
  linked: number;
};

export function planImportWrites(input: {
  athleteId: string;
  activities: readonly GarminImportedActivity[];
  known: ReadonlyMap<string, KnownLog>;
  /** The athlete's logs in the range that were made by hand: no Garmin id. A new activity may take one over. */
  manual?: readonly KnownLog[];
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
  let linked = 0;

  // The manual logs a new activity may take over, by day. Each can be taken once.
  const takenIds = new Set<string>();
  const manualByDate = new Map<DateKey, KnownLog[]>();
  for (const entry of input.manual ?? []) manualByDate.set(entry.date, [...(manualByDate.get(entry.date) ?? []), entry]);
  const activitiesByDate = new Map<DateKey, number>();
  for (const activity of unique) activitiesByDate.set(activity.date, (activitiesByDate.get(activity.date) ?? 0) + 1);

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

    const free = (manualByDate.get(activity.date) ?? []).filter((entry) => !takenIds.has(entry.id));
    const same = findManualMatch(activity, workouts, free, activitiesByDate.get(activity.date) ?? 1);
    if (same) {
      takenIds.add(same.id);
      writes[logPath(athleteId, same.date, same.id)] = linkManualLog(same.log, { activity, workouts, now });
      updated++;
      linked++;
      continue;
    }

    const id = input.newId();
    const log = applyImport(undefined, { athleteId, id, activity, workouts, now });
    writes[logPath(athleteId, log.date, id)] = log;
    created.push(log);
  }

  return { writes, created, updated, linked };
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
