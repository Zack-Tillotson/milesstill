// Manual check-ins (PRD FR-011, OQ-10): the time the athlete types, the note, and optional position text.
import type { CheckInInput } from "./records";
import { toDateTimeLocalValue } from "./dates";

export const MAX_CHECK_IN_NOTE_LENGTH = 280;
export const MAX_CHECK_IN_PLACE_LENGTH = 80;
/** A clock can be a little ahead of the server's. A check-in a minute ahead is accepted. */
const FUTURE_TOLERANCE_MS = 60_000;

// What a datetime-local input can give: date, hours, minutes, and optionally seconds.
const SHAPE = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2}))?$/;

export type TimeCheck = { ok: true; time: number } | { ok: false; error: string };

/**
 * A blank time means now. Otherwise it must be a real local date and time, and not later than now.
 * `now` is passed in so the rule can be tested.
 */
export function parseCheckInTime(value: string, now: number): TimeCheck {
  const trimmed = value.trim();
  if (trimmed === "") return { ok: true, time: now };
  const match = SHAPE.exec(trimmed);
  if (!match) return { ok: false, error: "Enter the time as a date and time." };
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const hour = Number(match[4]);
  const minute = Number(match[5]);
  const second = match[6] === undefined ? 0 : Number(match[6]);
  const date = new Date(year, month - 1, day, hour, minute, second);
  // Rejects rollovers such as 30 February, and local times that a daylight-saving change skips.
  const real =
    date.getFullYear() === year &&
    date.getMonth() === month - 1 &&
    date.getDate() === day &&
    date.getHours() === hour &&
    date.getMinutes() === minute;
  if (!real) return { ok: false, error: "Enter a real date and time." };
  if (date.getTime() > now + FUTURE_TOLERANCE_MS) return { ok: false, error: "A check-in cannot be later than now." };
  return { ok: true, time: date.getTime() };
}

export type CheckInDraft = { time: string; note: string; place: string };
export type CheckInErrors = Partial<Record<keyof CheckInDraft, string>>;
export type CheckInCheck = { ok: true; value: CheckInInput } | { ok: false; errors: CheckInErrors };

export function validateCheckInDraft(draft: CheckInDraft, now: number): CheckInCheck {
  const errors: CheckInErrors = {};
  const note = draft.note.trim();
  const place = draft.place.trim();
  const time = parseCheckInTime(draft.time, now);
  if (!time.ok) errors.time = time.error;
  if (note.length === 0) errors.note = "Write what is happening, for example 10 km, on pace.";
  else if (note.length > MAX_CHECK_IN_NOTE_LENGTH) errors.note = `Use ${MAX_CHECK_IN_NOTE_LENGTH} characters or fewer.`;
  if (place.length > MAX_CHECK_IN_PLACE_LENGTH) errors.place = `Use ${MAX_CHECK_IN_PLACE_LENGTH} characters or fewer.`;
  if (Object.keys(errors).length > 0 || !time.ok) return { ok: false, errors };
  return { ok: true, value: { time: time.time, note, ...(place ? { place } : {}) } };
}

/** The draft a new check-in form starts with: time set to now, and nothing else. */
export function newCheckInDraft(now: number): CheckInDraft {
  return { time: toDateTimeLocalValue(now), note: "", place: "" };
}
