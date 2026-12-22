// Validation for a run log entered in the app (FR-009, NFR-001). Pure. The messages are shown next to the fields.
import { isDateKey, type DateKey } from "@milesstill/shared";
import { isFeeling, isHeartRateZone, type Feeling, type HeartRateZone } from "./records";

export const LOG_LIMITS = {
  /** 1,000 km. A standard run is far below this; the limit stops a typing slip reaching storage. */
  maxDistanceMetres: 1_000_000,
  /** About 278 hours. */
  maxDurationSeconds: 1_000_000,
  maxCommentLength: 2000,
} as const;

export type LogFormInput = {
  date: DateKey | string;
  distanceMetres: number | null;
  durationSeconds: number | null;
  zone?: HeartRateZone | null;
  feeling?: Feeling | null;
  comment?: string | null;
};

export type LogFormField = "date" | "distanceMetres" | "durationSeconds" | "zone" | "feeling" | "comment";
export type LogErrors = Partial<Record<LogFormField, string>>;

/** The errors in a log form. Empty when the form can be saved. `today` stops a log dated in the future. */
export function validateRunLog(input: LogFormInput, today: DateKey): LogErrors {
  const errors: LogErrors = {};

  if (!isDateKey(input.date)) errors.date = "Choose a date.";
  else if (input.date > today) errors.date = "The date cannot be in the future.";

  if (input.distanceMetres === null || input.distanceMetres === undefined || Number.isNaN(input.distanceMetres)) {
    errors.distanceMetres = "Enter the distance.";
  } else if (input.distanceMetres <= 0) {
    errors.distanceMetres = "The distance must be more than zero.";
  } else if (input.distanceMetres > LOG_LIMITS.maxDistanceMetres) {
    errors.distanceMetres = "The distance is too large.";
  }

  if (input.durationSeconds === null || input.durationSeconds === undefined || Number.isNaN(input.durationSeconds)) {
    errors.durationSeconds = "Enter the time.";
  } else if (input.durationSeconds <= 0) {
    errors.durationSeconds = "The time must be more than zero.";
  } else if (input.durationSeconds > LOG_LIMITS.maxDurationSeconds) {
    errors.durationSeconds = "The time is too long.";
  }

  if (input.zone !== undefined && input.zone !== null && !isHeartRateZone(input.zone)) {
    errors.zone = "Choose a zone from 1 to 5.";
  }
  if (input.feeling !== undefined && input.feeling !== null && !isFeeling(input.feeling)) {
    errors.feeling = "Choose a feeling from 1 to 10.";
  }
  if (input.comment && input.comment.length > LOG_LIMITS.maxCommentLength) {
    errors.comment = `Keep the comment under ${LOG_LIMITS.maxCommentLength.toLocaleString("en-GB")} characters.`;
  }
  return errors;
}

export function hasErrors(errors: LogErrors): boolean {
  return Object.values(errors).some((message) => typeof message === "string");
}
