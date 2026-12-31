// The training diary's list: one row per day that has an entry, newest first. Pure.
import type { DateKey } from "@milesstill/shared";
import { hasNotes, type DayNotes } from "./notes";
import type { Feeling } from "./records";

/** How many characters of an entry the list shows before it is cut short. */
export const DIARY_EXCERPT_LENGTH = 90;

/** One day in the list: its date, how it felt, the start of what was written, and how many photos. */
export type DiaryRow = { date: DateKey; feeling: Feeling | null; excerpt: string; photos: number };

/** The start of a comment, on one line. Cut with an ellipsis when it is longer than the length. */
export function excerptOf(text: string, length: number = DIARY_EXCERPT_LENGTH): string {
  const flat = text.replace(/\s+/g, " ").trim();
  return flat.length > length ? `${flat.slice(0, length - 1)}…` : flat;
}

/** The days that have an entry, newest first. A day with nothing written in it has no row. */
export function diaryRowsFor(entries: ReadonlyMap<DateKey, DayNotes>): DiaryRow[] {
  return [...entries.entries()]
    .filter(([, entry]) => hasNotes(entry))
    .sort(([a], [b]) => b.localeCompare(a))
    .map(([date, entry]) => ({
      date,
      feeling: entry.feeling ?? null,
      excerpt: excerptOf(entry.comment ?? ""),
      photos: entry.attachments?.length ?? 0,
    }));
}
