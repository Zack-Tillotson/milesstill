// The weeks a plan covers, and the days in them (FR-005). Pure: no clock reads. Weeks run Monday to Sunday.
import { addDays, isDateKey, type DateKey } from "@milesstill/shared";
import { inRange, weekDays, weekStartOf } from "./week";
import type { DateRange } from "./records";

/** A plan can run for at most 52 weeks (a coach's plan for one season). */
export const MAX_PLAN_DAYS = 364;

export type GridDay = { date: DateKey; inPlan: boolean };
export type GridWeek = { weekStart: DateKey; days: GridDay[] };

function utcMillis(key: DateKey): number {
  const [year, month, day] = key.split("-").map(Number);
  return Date.UTC(year, month - 1, day);
}

/** The number of days from `from` to `to`, both inclusive. Expects two valid date keys in order. */
export function inclusiveDays(from: DateKey, to: DateKey): number {
  return Math.round((utcMillis(to) - utcMillis(from)) / 86_400_000) + 1;
}

/**
 * The range a plan covers, or null when its dates are not real days, end before they start, or run longer than
 * 52 weeks. Callers show the field errors; the grid is not built from an invalid range.
 */
export function planRangeFor(startDate: string, endDate: string): DateRange | null {
  if (!isDateKey(startDate) || !isDateKey(endDate)) return null;
  if (endDate < startDate) return null;
  if (inclusiveDays(startDate, endDate) > MAX_PLAN_DAYS) return null;
  return { from: startDate, to: endDate };
}

/**
 * The weeks that touch a plan's range, oldest first. The first and last weeks may hang past the plan: those
 * days have `inPlan: false`, so the editor shows them but does not let a workout go on them.
 */
export function planWeeks(range: DateRange): GridWeek[] {
  const weeks: GridWeek[] = [];
  const last = weekStartOf(range.to);
  for (let weekStart = weekStartOf(range.from); weekStart <= last; weekStart = addDays(weekStart, 7)) {
    weeks.push({
      weekStart,
      days: weekDays(weekStart).map((date) => ({ date, inPlan: inRange(date, range) })),
    });
  }
  return weeks;
}

/** The items dated on one day, in their given order. */
export function workoutsOn<T extends { date: string }>(items: readonly T[], date: DateKey): T[] {
  return items.filter((item) => item.date === date);
}
