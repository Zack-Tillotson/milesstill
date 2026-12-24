// The write side of a manual strength session (D-123). Pure: the adapter stores what these return.
import type { DateKey } from "@milesstill/shared";
import type { HeartRateZone, StrengthSession } from "./records";
import { newManualStrengthSession, type StrengthInput } from "./strength";

/** The input to log a session by hand. The duration is in seconds and is required. */
export type StrengthCreateInput = StrengthInput & { athleteId: string; durationSeconds: number };

/** The fields an athlete can change on a session they logged. Null clears an optional field. */
export type StrengthPatch = Partial<{
  date: DateKey;
  durationSeconds: number;
  name: string | null;
  zone: HeartRateZone | null;
  totalSets: number | null;
  totalReps: number | null;
}>;

export function newStrengthSession(input: StrengthCreateInput, id: string, now: number): StrengthSession {
  return newManualStrengthSession(input, { id, athleteId: input.athleteId }, now);
}

/** Applies a patch to a manual session. Null removes an optional field. Garmin sessions are never edited through here. */
export function editStrengthSession(current: StrengthSession, patch: StrengthPatch, now: number): StrengthSession {
  if (current.source !== "manual") throw new Error("A Garmin session is changed in Garmin, not here.");
  const next: StrengthSession = { ...current, updatedAt: now };
  if (patch.date !== undefined) next.date = patch.date;
  if (patch.durationSeconds !== undefined) next.durationSeconds = patch.durationSeconds;
  for (const key of ["name", "zone", "totalSets", "totalReps"] as const) {
    if (patch[key] === undefined) continue;
    if (patch[key] === null) delete next[key];
    else (next as unknown as Record<string, unknown>)[key] = patch[key];
  }
  return next;
}

