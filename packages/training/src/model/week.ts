// Calendar helpers for the training views. A week runs Monday to Sunday (ISO). Pure: no clock reads, so
// callers pass "today" explicitly.
import { addDays, isDateKey, type DateKey } from "@milesstill/shared";
import type { DateRange } from "./records";

const WEEKDAY_SHORT = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"] as const;
const WEEKDAY_LONG = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"] as const;
const MONTH_SHORT = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"] as const;
const MONTH_LONG = [
  "January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December",
] as const;

function parts(key: DateKey): [number, number, number] {
  if (!isDateKey(key)) throw new RangeError(`Not a date key: ${key}`);
  const [year, month, day] = key.split("-").map(Number);
  return [year, month, day];
}

/** The day of the week, Monday = 0 to Sunday = 6. */
export function weekdayIndex(key: DateKey): number {
  const [year, month, day] = parts(key);
  return (new Date(Date.UTC(year, month - 1, day)).getUTCDay() + 6) % 7;
}

/** The Monday that starts the week containing a date. */
export function weekStartOf(key: DateKey): DateKey {
  return addDays(key, -weekdayIndex(key));
}

/** The seven date keys of the week that starts on `weekStart`. */
export function weekDays(weekStart: DateKey): DateKey[] {
  return Array.from({ length: 7 }, (_, index) => addDays(weekStart, index));
}

/** The first and last day of the week that starts on `weekStart`, both inclusive. */
export function weekRange(weekStart: DateKey): DateRange {
  return { from: weekStart, to: addDays(weekStart, 6) };
}

/** The week starting `weeks` weeks after (or before, if negative) the given week. */
export function shiftWeek(weekStart: DateKey, weeks: number): DateKey {
  return addDays(weekStart, weeks * 7);
}

/** The start of each of the last `count` weeks, oldest first, ending with the week that contains `today`. */
export function recentWeekStarts(today: DateKey, count: number): DateKey[] {
  const current = weekStartOf(today);
  return Array.from({ length: count }, (_, index) => shiftWeek(current, index - (count - 1)));
}

/** Short weekday name, for example "Sun". */
export function weekdayLabel(key: DateKey): string {
  return WEEKDAY_SHORT[weekdayIndex(key)];
}

/** Day and short month, for example "20 Dec". */
export function formatDayMonth(key: DateKey): string {
  const [, month, day] = parts(key);
  return `${day} ${MONTH_SHORT[month - 1]}`;
}

/** A full date in words, for example "Sunday 20 December 2026". */
export function formatLongDate(key: DateKey): string {
  const [year, month, day] = parts(key);
  return `${WEEKDAY_LONG[weekdayIndex(key)]} ${day} ${MONTH_LONG[month - 1]} ${year}`;
}

/** A week in words, for example "14 to 20 Dec" or "28 Dec to 3 Jan". */
export function formatWeekRange(weekStart: DateKey): string {
  const range = weekRange(weekStart);
  const [, startMonth, startDay] = parts(range.from);
  const [, endMonth, endDay] = parts(range.to);
  if (startMonth === endMonth) return `${startDay} to ${endDay} ${MONTH_SHORT[endMonth - 1]}`;
  return `${startDay} ${MONTH_SHORT[startMonth - 1]} to ${endDay} ${MONTH_SHORT[endMonth - 1]}`;
}

/** Is a date inside a range, both ends inclusive. Date keys sort as strings, so this is a string compare. */
export function inRange(date: DateKey, range: DateRange): boolean {
  return date >= range.from && date <= range.to;
}
