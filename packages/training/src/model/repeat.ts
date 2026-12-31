// Repeating a workout: the same workout on several weekdays, for several weeks. A runner who adds a Monday run can also
// put it on Wednesday and Friday for three weeks, without adding each copy by hand.
import { addDays, isDateKey, type DateKey } from "@milesstill/shared";
import type { DateRange } from "./records";
import { weekStartOf } from "./week";

export const MAX_REPEAT_WEEKS = 12;

/** The weekdays, Monday = 0 to Sunday = 6, as the editor's day checkboxes list them. */
export const WEEKDAY_NAMES = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"] as const;

/**
 * The dates a workout lands on when it repeats on the chosen weekdays (Monday = 0) for `weeks` weeks. The first week is
 * the week that contains `date`, so one week means this week only. The result is sorted and has no repeats.
 */
export function repeatDates(date: DateKey, weekdays: readonly number[], weeks: number): DateKey[] {
  if (!isDateKey(date)) return [];
  const start = weekStartOf(date);
  const dates = new Set<DateKey>();
  for (let week = 0; week < weeks; week += 1) {
    for (const day of weekdays) {
      if (Number.isInteger(day) && day >= 0 && day <= 6) dates.add(addDays(start, week * 7 + day));
    }
  }
  return [...dates].sort();
}

export type RepeatCheck = {
  /** The dates the workout will be added on, inside the plan. */
  dates: DateKey[];
  /** How many chosen dates fall outside the plan's dates. */
  outside: number;
  /** A message when the choice cannot be saved, or undefined. */
  error?: string;
};

/** Works out what a repeat choice will add, against the plan's dates (or no limit when the plan's dates are not set). */
export function checkRepeat(date: DateKey, weekdays: readonly number[], weeks: number, range: DateRange | null): RepeatCheck {
  if (weekdays.length === 0) return { dates: [], outside: 0, error: "Choose at least one day." };
  if (!Number.isInteger(weeks) || weeks < 1 || weeks > MAX_REPEAT_WEEKS) {
    return { dates: [], outside: 0, error: `Repeat for 1 to ${MAX_REPEAT_WEEKS} weeks.` };
  }
  const all = repeatDates(date, weekdays, weeks);
  const dates = range ? all.filter((d) => d >= range.from && d <= range.to) : all;
  const outside = all.length - dates.length;
  if (outside > 0) {
    return { dates, outside, error: `${outside === 1 ? "One copy falls" : `${outside} copies fall`} outside the plan's dates. Choose fewer weeks or other days.` };
  }
  return { dates, outside };
}
