// Display formats for dates in coaching views. Pure. Dates in the app are shown in British English.
import type { DateKey } from "@milesstill/shared";

const dayFormat = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
const dateTimeFormat = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "UTC",
});

/** A date key (YYYY-MM-DD, no time zone) as "19 Dec 2026". */
export function formatDateKey(key: DateKey): string {
  return dayFormat.format(new Date(`${key}T00:00:00Z`));
}

/** An instant as "21 Dec, 09:00 UTC". Shown in UTC so the expiry reads the same for every viewer. */
export function formatInstant(ms: number): string {
  return `${dateTimeFormat.format(new Date(ms))} UTC`;
}

/** Whole days, rounded up, from now until the instant, never below 0. */
export function daysUntil(ms: number, now: number): number {
  return Math.max(0, Math.ceil((ms - now) / (24 * 60 * 60 * 1000)));
}
