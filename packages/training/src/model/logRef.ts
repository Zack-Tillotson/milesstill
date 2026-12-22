// The one query parameter that names an existing log: `l=<date>_<logId>` (see docs/development/notes/training.md).
// The date comes first because the database path needs it, and the id can be any key without "/" or "_" in its date.
import { isDateKey, type DateKey } from "@milesstill/shared";

const FORBIDDEN = /[.#$[\]/]/;

export function logRef(date: DateKey, logId: string): string {
  return `${date}_${logId}`;
}

/** Reads `<date>_<logId>`. Returns null for anything else, so a bad link shows a message, not a crash. */
export function parseLogRef(value: string | null | undefined): { date: DateKey; logId: string } | null {
  if (!value) return null;
  const separator = value.indexOf("_");
  if (separator === -1) return null;
  const date = value.slice(0, separator);
  const logId = value.slice(separator + 1);
  if (!isDateKey(date) || logId.length === 0 || FORBIDDEN.test(logId)) return null;
  return { date, logId };
}
