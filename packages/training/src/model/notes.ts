// The athlete's diary entry for a day: how it felt, what they wrote, and photos (D-111, D-116). They are kept per day, apart from
// the run's figures, so they can be written before the run is imported and are not touched when it is. A day need not have a
// run: the diary is also where the athlete writes about a day with no workout. Pure. The type names keep the notes wording,
// which is what the record holds.
import type { DateKey } from "@milesstill/shared";
import { ATTACHMENT_LIMITS, type Attachment } from "@milesstill/media/model";
import type { Feeling, RunLog } from "./records";
import { isFeeling } from "./records";

export const NOTE_LIMITS = { maxCommentLength: 2000 } as const;

/** The notes on one day. Any part may be missing, but not all of them. */
export type DayNotes = { feeling?: Feeling; comment?: string; attachments?: Attachment[] };

/** What the notes form holds: empty fields are null, "" or an empty list. */
export type NotesForm = { feeling: Feeling | null; comment: string; attachments: Attachment[] };

export type NotesErrors = { feeling?: string; comment?: string; attachments?: string };

/** Whether a day has anything in its notes. */
export function hasNotes(notes: DayNotes | undefined): boolean {
  return notes !== undefined && (notes.feeling !== undefined || Boolean(notes.comment) || (notes.attachments?.length ?? 0) > 0);
}

/** The record as stored, one per athlete per day. Written by the athlete. */
export type StoredNotes = DayNotes & { updatedAt: number };

export function notesFormOf(notes: DayNotes | undefined): NotesForm {
  return { feeling: notes?.feeling ?? null, comment: notes?.comment ?? "", attachments: [...(notes?.attachments ?? [])] };
}

/** The stored notes for a form, or null when the form is empty (so the day has no record). */
export function notesFromForm(form: NotesForm): DayNotes | null {
  const comment = form.comment.trim();
  const notes: DayNotes = {};
  if (isFeeling(form.feeling)) notes.feeling = form.feeling;
  if (comment) notes.comment = comment;
  if (form.attachments.length > 0) notes.attachments = [...form.attachments];
  return hasNotes(notes) ? notes : null;
}

export function validateNotes(form: NotesForm): NotesErrors {
  const errors: NotesErrors = {};
  if (form.feeling !== null && !isFeeling(form.feeling)) errors.feeling = "Choose a feeling from 1 to 10.";
  if (form.comment.trim().length > NOTE_LIMITS.maxCommentLength) {
    errors.comment = `Keep the comment under ${NOTE_LIMITS.maxCommentLength.toLocaleString("en-GB")} characters.`;
  }
  if (form.attachments.length > ATTACHMENT_LIMITS.maxPerItem) errors.attachments = `Add up to ${ATTACHMENT_LIMITS.maxPerItem} photos.`;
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
  // Photos only ever come from the notes record: a log has none.
  if (stored.attachments && stored.attachments.length > 0) result.attachments = stored.attachments;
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
