// Strength sessions (D-123, FR-025). A session has a duration and optional heart-rate, calories and set and rep totals,
// and never a distance or a pace. Pure: the records, the validation, and the day status for a strength workout.
import type { DateKey } from "@milesstill/shared";
import type { HeartRateZone, LogSource, StrengthSession } from "./records";
import { isHeartRateZone } from "./records";

/** The most a session can hold. A session is a short thing: an hour or two, a few dozen sets. */
export const STRENGTH_LIMITS = {
  nameMax: 80,
  durationMax: 60 * 60 * 6,
  setsMax: 500,
  repsMax: 10_000,
  caloriesMax: 10_000,
  heartRateMin: 30,
  heartRateMax: 250,
} as const;

export type StrengthInput = {
  date: DateKey;
  /** Seconds. */
  durationSeconds: number | null;
  name?: string;
  zone?: HeartRateZone | null;
  totalSets?: number | null;
  totalReps?: number | null;
};

export type StrengthErrors = Partial<Record<"date" | "durationSeconds" | "name" | "zone" | "totalSets" | "totalReps", string>>;

/** The rules for a session typed in by hand. A session needs a time; the rest is optional. */
export function validateStrengthInput(input: StrengthInput): { ok: true } | { ok: false; errors: StrengthErrors } {
  const errors: StrengthErrors = {};
  const { durationSeconds } = input;
  if (durationSeconds === null || !Number.isFinite(durationSeconds) || durationSeconds <= 0) {
    errors.durationSeconds = "Enter how long the session lasted.";
  } else if (durationSeconds > STRENGTH_LIMITS.durationMax) {
    errors.durationSeconds = "That is longer than a session can be.";
  }
  if (input.name !== undefined && input.name.trim().length > STRENGTH_LIMITS.nameMax) {
    errors.name = `Use ${STRENGTH_LIMITS.nameMax} characters or fewer.`;
  }
  if (input.zone !== undefined && input.zone !== null && !isHeartRateZone(input.zone)) errors.zone = "Choose a zone from 1 to 5.";
  for (const [key, value, max] of [
    ["totalSets", input.totalSets, STRENGTH_LIMITS.setsMax],
    ["totalReps", input.totalReps, STRENGTH_LIMITS.repsMax],
  ] as const) {
    if (value !== undefined && value !== null && (!Number.isInteger(value) || value < 0 || value > max)) {
      errors[key] = `Enter a whole number from 0 to ${max}.`;
    }
  }
  return Object.keys(errors).length === 0 ? { ok: true } : { ok: false, errors };
}

/** The record a manual session is saved as. Empty optional fields are left out, not stored as undefined. */
export function newManualStrengthSession(
  input: StrengthInput & { durationSeconds: number },
  ids: { id: string; athleteId: string },
  now: number,
): StrengthSession {
  const name = input.name?.trim();
  return {
    id: ids.id,
    athleteId: ids.athleteId,
    date: input.date,
    source: "manual" as LogSource,
    durationSeconds: input.durationSeconds,
    ...(name ? { name } : {}),
    ...(input.zone ? { zone: input.zone } : {}),
    ...(input.totalSets != null ? { totalSets: input.totalSets } : {}),
    ...(input.totalReps != null ? { totalReps: input.totalReps } : {}),
    createdAt: now,
    updatedAt: now,
  };
}

/**
 * The status of a strength workout on its day. A session on that day makes it done. Today reads "today" until a session
 * is logged. Before today with no session it is missed. Otherwise it is planned.
 */
export function strengthDayStatus(
  date: DateKey,
  sessions: readonly Pick<StrengthSession, "date">[],
  today: DateKey,
): "done" | "today" | "missed" | "planned" {
  if (sessions.some((session) => session.date === date)) return "done";
  if (date === today) return "today";
  return date < today ? "missed" : "planned";
}
