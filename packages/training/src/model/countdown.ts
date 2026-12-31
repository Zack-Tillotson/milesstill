// The countdown to the owner's race, in days and in words (ADR-027). Pure: the dates are passed in, so the rule is tested.
import type { DateKey } from "@milesstill/shared";

const DAY_MS = 24 * 60 * 60 * 1000;

function utcOf(key: DateKey): number {
  const [year, month, day] = key.split("-").map(Number);
  return Date.UTC(year, month - 1, day);
}

/** Whole calendar days from one date key to another: 0 on the same day, negative when `to` is before `from`. */
export function daysBetween(from: DateKey, to: DateKey): number {
  // Counted in UTC, so a clock change between the two dates does not shorten or lengthen a day.
  return Math.round((utcOf(to) - utcOf(from)) / DAY_MS);
}

/** "21 days to Coastal Marathon", "1 day to …", "… is today", or "… was 2 days ago" once the day has passed. */
export function countdownText(name: string, days: number): string {
  if (days > 1) return `${days} days to ${name}`;
  if (days === 1) return `1 day to ${name}`;
  if (days === 0) return `${name} is today`;
  const ago = -days;
  return `${name} was ${ago === 1 ? "1 day" : `${ago} days`} ago`;
}
