// Weigh-ins, one a day, for the weight check-in in the diary (a supplementary feature). Shown and entered in pounds and ounces.
// Stored in kilograms to the gram, which is finer than an ounce, so a weight entered in pounds and ounces reads back as the same
// pounds and ounces. A day with no weigh-in is a gap, not a zero: weight is never counted as 0. Pure: the memory and database
// ports use the same functions.
import { addDays, type DateKey } from "@milesstill/shared";

export const WEIGHT_LIMITS = { minKg: 20, maxKg: 300 } as const;

const OUNCES_PER_POUND = 16;
const KG_PER_OUNCE = 0.028349523125;

export function isWeightKg(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value) && value >= WEIGHT_LIMITS.minKg && value <= WEIGHT_LIMITS.maxKg;
}

/** A weight in kilograms, to the gram: the precision the app stores. */
export function roundKg(kg: number): number {
  return Math.round(kg * 1000) / 1000;
}

/** A stored weight as whole pounds and whole ounces, rounded to the nearest ounce. */
export function poundsAndOunces(kg: number): { pounds: number; ounces: number } {
  const totalOunces = Math.round(kg / KG_PER_OUNCE);
  return { pounds: Math.floor(totalOunces / OUNCES_PER_POUND), ounces: totalOunces % OUNCES_PER_POUND };
}

/** The limits as pounds and ounces, for the form's message. */
export function weightLimitsText(): { min: string; max: string } {
  return { min: formatWeight(WEIGHT_LIMITS.minKg), max: formatWeight(WEIGHT_LIMITS.maxKg) };
}

/** The weight the form holds, as kilograms to the gram, or null when the pounds are empty, the ounces are out of 0 to 15, or the result is out of range. A blank ounces field counts as 0. */
export function kgFromPoundsOunces(pounds: number | string, ounces: number | string): number | null {
  const lb = toNumber(pounds);
  const oz = ounces === "" ? 0 : toNumber(ounces);
  if (lb === null || oz === null || !Number.isInteger(lb) || !Number.isInteger(oz) || lb < 0 || oz < 0 || oz >= OUNCES_PER_POUND) return null;
  const kg = roundKg((lb * OUNCES_PER_POUND + oz) * KG_PER_OUNCE);
  return isWeightKg(kg) ? kg : null;
}

function toNumber(value: number | string): number | null {
  const parsed = typeof value === "number" ? value : value.trim() === "" ? Number.NaN : Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

/** What to say when the form's weight is not usable, or null when it is (or when the pounds are still empty). */
export function weightError(pounds: number | string, ounces: number | string): string | null {
  if (pounds === "") return null;
  const oz = ounces === "" ? 0 : toNumber(ounces);
  if (oz !== null && Number.isInteger(oz) && (oz < 0 || oz >= OUNCES_PER_POUND)) return "Ounces go from 0 to 15.";
  if (kgFromPoundsOunces(pounds, ounces) !== null) return null;
  const { min, max } = weightLimitsText();
  return `Enter a weight from ${min} to ${max}.`;
}

/** The text for a weight: "172 lb 13 oz". */
export function formatWeight(kg: number): string {
  const { pounds, ounces } = poundsAndOunces(kg);
  return `${pounds} lb ${ounces} oz`;
}

/** One weigh-in: its day and the weight in kilograms. */
export type WeighIn = { date: DateKey; kg: number };

/** The weigh-ins in a range, oldest first. */
export function weighInsIn(readings: ReadonlyMap<DateKey, number>): WeighIn[] {
  return [...readings.entries()].map(([date, kg]) => ({ date, kg })).sort((a, b) => a.date.localeCompare(b.date));
}

/** The first day of the window the chart reads, for `weeks` weeks ending on `today`. */
export function weightWindowStart(today: DateKey, weeks: number): DateKey {
  return addDays(today, -(7 * weeks - 1));
}

/** The first and latest weigh-in in a list, oldest first, or null when there are none. */
export function weighInSummary(weighIns: readonly WeighIn[]): { first: WeighIn; latest: WeighIn } | null {
  if (weighIns.length === 0) return null;
  return { first: weighIns[0], latest: weighIns[weighIns.length - 1] };
}

/** The change from the first weigh-in to the latest, in whole ounces, signed: negative is down. Zero with one weigh-in. */
export function weightChangeOunces(summary: { first: WeighIn; latest: WeighIn }): number {
  return Math.round(summary.latest.kg / KG_PER_OUNCE) - Math.round(summary.first.kg / KG_PER_OUNCE);
}

/** The change as words: "Down 1 lb 4 oz", "Up 3 oz", or "No change". */
export function describeWeightChange(ounces: number): string {
  if (ounces === 0) return "No change";
  const size = Math.abs(ounces);
  const amount = size >= OUNCES_PER_POUND ? `${Math.floor(size / OUNCES_PER_POUND)} lb ${size % OUNCES_PER_POUND} oz` : `${size} oz`;
  return ounces < 0 ? `Down ${amount}` : `Up ${amount}`;
}

/** Whole days from `from` to `date`. Both are calendar days, so daylight saving does not shift the count. */
export function daysBetween(from: DateKey, date: DateKey): number {
  const [fy, fm, fd] = from.split("-").map(Number);
  const [y, m, d] = date.split("-").map(Number);
  return Math.round((Date.UTC(y, m - 1, d) - Date.UTC(fy, fm - 1, fd)) / 86_400_000);
}

/** A weight in pounds, unrounded, for the chart's scale. */
export function poundsOf(kg: number): number {
  return kg / (OUNCES_PER_POUND * KG_PER_OUNCE);
}
