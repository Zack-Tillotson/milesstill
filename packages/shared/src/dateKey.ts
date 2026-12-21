// Calendar data is keyed by ISO date, e.g. "2026-12-20" (HLD section 9.1). The database sorts by key,
// so a date range is one ordered read. A date key is a calendar day with no time zone.

export type DateKey = string;

const SHAPE = /^(\d{4})-(\d{2})-(\d{2})$/;

/** Is this a real calendar date written as YYYY-MM-DD? "2026-02-30" is not. */
export function isDateKey(value: unknown): value is DateKey {
  if (typeof value !== "string") return false;
  const match = SHAPE.exec(value);
  if (!match) return false;
  const [year, month, day] = [Number(match[1]), Number(match[2]), Number(match[3])];
  const date = new Date(Date.UTC(year, month - 1, day));
  return date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day;
}

/** The date key for a Date, using the calendar day in the runner's own time zone. */
export function dateKeyOf(date: Date): DateKey {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/** The date key `days` after (or before, if negative) a date key. */
export function addDays(key: DateKey, days: number): DateKey {
  if (!isDateKey(key)) throw new Error(`Not a date key: ${key}`);
  const [year, month, day] = key.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day + days));
  return date.toISOString().slice(0, 10);
}
