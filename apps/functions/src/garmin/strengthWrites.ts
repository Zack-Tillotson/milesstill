// What one import run writes to `strengthSessions/{athleteId}` (D-123, FR-025). Pure: the caller reads the known sessions and
// the activities, and writes what this returns. Strength sessions never match a run and never take over a manual one.
//
// - A new activity becomes a Garmin session, with the activity's figures and the Garmin type key it came from.
// - A known activity (same Garmin id) updates its session from Garmin. A session that changes nothing is not written.
import type { ImportedStrengthSession, StrengthSession } from "@milesstill/training/model";
import { strengthSessionPath } from "@milesstill/firebase/paths";
import type { DateKey } from "@milesstill/shared";

/** A session already in the database for an activity the import has seen before. */
export type KnownStrength = { id: string; date: DateKey; session: StrengthSession };

export type StrengthWritePlan = {
  /** Database path to session value. Full paths, ready for one multi-location update. */
  writes: Record<string, StrengthSession>;
  created: number;
  updated: number;
};

/** The figures Garmin owns on a session. A Garmin session is never edited in the app, so these always follow Garmin. */
function garminFigures(imported: ImportedStrengthSession) {
  return {
    durationSeconds: imported.durationSeconds,
    ...(imported.name ? { name: imported.name } : {}),
    ...(imported.zone ? { zone: imported.zone } : {}),
    ...(imported.averageHeartRate !== undefined ? { averageHeartRate: imported.averageHeartRate } : {}),
    ...(imported.maxHeartRate !== undefined ? { maxHeartRate: imported.maxHeartRate } : {}),
    ...(imported.calories !== undefined ? { calories: imported.calories } : {}),
    ...(imported.totalSets !== undefined ? { totalSets: imported.totalSets } : {}),
    ...(imported.totalReps !== undefined ? { totalReps: imported.totalReps } : {}),
    ...(imported.activityTypeKey ? { activityTypeKey: imported.activityTypeKey } : {}),
  };
}

const FIGURE_KEYS = ["durationSeconds", "name", "zone", "averageHeartRate", "maxHeartRate", "calories", "totalSets", "totalReps", "activityTypeKey"] as const;

function sameFigures(a: StrengthSession, b: ReturnType<typeof garminFigures>): boolean {
  return FIGURE_KEYS.every((key) => (a as Record<string, unknown>)[key] === (b as Record<string, unknown>)[key]);
}

export function planStrengthWrites(input: {
  athleteId: string;
  sessions: readonly ImportedStrengthSession[];
  known: ReadonlyMap<string, KnownStrength>;
  now: number;
  newId: () => string;
}): StrengthWritePlan {
  const { athleteId, known, now } = input;
  // One entry per activity id: a repeat inside the batch is dropped.
  const firstById = new Map<string, ImportedStrengthSession>();
  for (const session of input.sessions) if (!firstById.has(session.externalId)) firstById.set(session.externalId, session);

  const writes: Record<string, StrengthSession> = {};
  let created = 0;
  let updated = 0;
  for (const imported of firstById.values()) {
    const figures = garminFigures(imported);
    const existing = known.get(imported.externalId);
    if (existing) {
      if (sameFigures(existing.session, figures)) continue;
      // Fields Garmin no longer sends are dropped: the session follows Garmin.
      const base: StrengthSession = { ...existing.session };
      for (const key of FIGURE_KEYS) delete (base as Record<string, unknown>)[key];
      writes[strengthSessionPath(athleteId, existing.date, existing.id)] = { ...base, ...figures, updatedAt: now };
      updated += 1;
      continue;
    }
    const id = input.newId();
    writes[strengthSessionPath(athleteId, imported.date, id)] = {
      id,
      athleteId,
      date: imported.date,
      source: "garmin",
      externalId: imported.externalId,
      ...figures,
      createdAt: now,
      updatedAt: now,
    };
    created += 1;
  }
  return { writes, created, updated };
}
