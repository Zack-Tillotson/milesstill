// Drinks logged per day, for the drinks chart in the diary (a secondary feature). A day's count is a whole number from 0 to 50.
// Zero is a day logged with none. A day with no record was not logged, so it is left out of the totals rather than counted as
// none. Pure: the memory and database ports use the same functions.
import { addDays, type DateKey } from "@milesstill/shared";

export const DRINK_LIMITS = { maxPerDay: 50 } as const;

export function isDrinkCount(value: unknown): value is number {
  return typeof value === "number" && Number.isInteger(value) && value >= 0 && value <= DRINK_LIMITS.maxPerDay;
}

/** The count the form holds, as a whole number, or null when the field is empty or not a count in range. */
export function countFromInput(value: number | string): number | null {
  const count = typeof value === "number" ? value : value.trim() === "" ? Number.NaN : Number(value);
  return isDrinkCount(count) ? count : null;
}

/** What to say when the form's count is not usable, or null when it is. */
export function drinkError(value: number | string): string | null {
  return countFromInput(value) === null ? `Enter a whole number from 0 to ${DRINK_LIMITS.maxPerDay}.` : null;
}

/** One block of the chart: seven days, from `from` to `to` inclusive. */
export type DrinkWeek = { from: DateKey; to: DateKey; total: number; daysLogged: number };

/** The first day the chart reads: the start of the oldest block, so every block is inside the range that is read. */
export function drinkWindowStart(today: DateKey, weeks: number): DateKey {
  return addDays(today, -(7 * weeks - 1));
}

/** The seven-day blocks that end on `today`, oldest first. A day with no record adds nothing and is not counted as logged. */
export function drinkWeeks(drinks: ReadonlyMap<DateKey, number>, today: DateKey, weeks: number): DrinkWeek[] {
  return Array.from({ length: weeks }, (_, index) => {
    const to = addDays(today, -7 * (weeks - 1 - index));
    const from = addDays(to, -6);
    let total = 0;
    let daysLogged = 0;
    for (let offset = 0; offset < 7; offset += 1) {
      const count = drinks.get(addDays(from, offset));
      if (count !== undefined) {
        total += count;
        daysLogged += 1;
      }
    }
    return { from, to, total, daysLogged };
  });
}
