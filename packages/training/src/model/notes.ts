// The athlete's notes on a day's run: how it felt and any comment (D-111). They are kept per day, apart from the run's
// figures, so they can be written before the run is imported and are not touched when it is. Pure.
import type { DateKey } from "@milestill/shared";
import type { Feeling, RunLog } from "./records";
import { isFeeling } from "./records";

export const NOTE_LIMITS = { maxCommentLength: 2000 } as const;

/** The notes on one day. Either part may be missing. */
export type DayNotes = { feeling?: Feeling; comment?: string };

/** What the notes form holds: empty fields are null or "". */
export type NotesForm = { feeling: Feeling | null; comment: string };

export type NotesErrors = { feeling?: string; comment?: string };

/** The record as stored, one per athlete per day. Written by the athlete. */
export type StoredNotes = DayNotes & { updatedAt: number };

export function notesFormOf(notes: DayNotes | undefined): NotesForm {
  return { feeling: notes?.feeling ?? null, comment: notes?.comment ?? "" };
}

/** The stored notes for a form, or null when the form is empty (so the day has no record). */
export function notesFromForm(form: NotesForm): DayNotes | null {
  const comment = form.comment.trim();
  const notes: DayNotes = {};
  if (isFeeling(form.feeling)) notes.feeling = form.feeling;
  if (comment) notes.comment = comment;
  return notes.feeling === undefined && notes.comment === undefined ? null : notes;
}

export function validateNotes(form: NotesForm): NotesErrors {
  const errors: NotesErrors = {};
  if (form.feeling !== null && !isFeeling(form.feeling)) errors.feeling = "Choose a feeling from 1 to 10.";
  if (form.comment.trim().length > NOTE_LIMITS.maxCommentLength) {
    errors.comment = `Keep the comment under ${NOTE_LIMITS.maxCommentLength.toLocaleString("en-GB")} characters.`;
  }
  return errors;
}

/**
 * A day's notes as shown. The notes record wins. A run logged before notes existed kept its feeling and comment on the
 * log, so those are the fallback. A log's comment is never shown in place of a note the athlete wrote.
 */
export function dayNotesFor(date: DateKey, notes: ReadonlyMap<DateKey, DayNotes>, logs: readonly RunLog[]): DayNotes {
  const stored = notes.get(date) ?? {};
  const dayLogs = logs.filter((log) => log.date === date);
  const feeling = stored.feeling ?? dayLogs.find((log) => log.feeling !== undefined)?.feeling;
  const comment = stored.comment ?? dayLogs.find((log) => log.comment)?.comment;
  const result: DayNotes = {};
  if (feeling !== undefined) result.feeling = feeling;
  if (comment !== undefined) result.comment = comment;
  return result;
}

/** The feeling for each day that has one, from the notes first and then the logs. Used for the week's average. */
export function feelingByDate(notes: ReadonlyMap<DateKey, DayNotes>, logs: readonly RunLog[]): Map<DateKey, number> {
  const byDate = new Map<DateKey, number>();
  for (const log of logs) {
    if (log.feeling !== undefined && !byDate.has(log.date)) byDate.set(log.date, log.feeling);
  }
  for (const [date, value] of notes) {
    if (value.feeling !== undefined) byDate.set(date, value.feeling);
  }
  return byDate;
}
