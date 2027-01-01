// Weigh-ins, one a day, for the weight check-in in the diary (a supplementary feature). Stored in kilograms to one decimal place.
// Shown in pounds when the athlete's distance unit is miles, and in kilograms when it is kilometres, so there is no separate
// setting. A day with no weigh-in is a gap, not a zero: weight is never counted as 0. Pure: the memory and database ports use
// the same functions.
import type { DistanceUnit } from "@milesstill/core/units";
import { addDays, type DateKey } from "@milesstill/shared";

export const WEIGHT_LIMITS = { minKg: 20, maxKg: 300 } as const;

const KG_PER_LB = 0.45359237;

export function isWeightKg(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value) && value >= WEIGHT_LIMITS.minKg && value <= WEIGHT_LIMITS.maxKg;
}

/** The unit a weight is shown in: pounds with miles, kilograms with kilometres. */
export function weightUnitOf(unit: DistanceUnit): "lb" | "kg" {
  return unit === "mi" ? "lb" : "kg";
}

/** A weight to one decimal place, as the app stores it. */
export function roundKg(kg: number): number {
  return Math.round(kg * 10) / 10;
}

/** The weight in the unit shown, to one decimal place. */
export function shownWeight(kg: number, unit: DistanceUnit): number {
  const value = unit === "mi" ? kg / KG_PER_LB : kg;
  return Math.round(value * 10) / 10;
}

/** The limits in the unit shown, as whole numbers, for the form's message and bounds. */
export function weightLimitsIn(unit: DistanceUnit): { min: number; max: number } {
  return { min: Math.round(shownWeight(WEIGHT_LIMITS.minKg, unit)), max: Math.round(shownWeight(WEIGHT_LIMITS.maxKg, unit)) };
}

/** The weight the form holds, in the unit shown, as kilograms to one decimal: null when it is empty or out of range. */
export function kgFromInput(value: number | string, unit: DistanceUnit): number | null {
  const shown = typeof value === "number" ? value : value.trim() === "" ? Number.NaN : Number(value);
  if (!Number.isFinite(shown)) return null;
  const kg = roundKg(unit === "mi" ? shown * KG_PER_LB : shown);
  return isWeightKg(kg) ? kg : null;
}

/** What to say when the form's weight is not usable, in the unit shown, or null when it is. */
export function weightError(value: number | string, unit: DistanceUnit): string | null {
  if (value === "") return null;
  if (kgFromInput(value, unit) !== null) return null;
  const { min, max } = weightLimitsIn(unit);
  return `Enter a weight from ${min} to ${max} ${weightUnitOf(unit)}.`;
}

/** The text for a weight, in the unit shown: "157.4 lb" or "71.4 kg". */
export function formatWeight(kg: number, unit: DistanceUnit): string {
  return `${shownWeight(kg, unit).toFixed(1)} ${weightUnitOf(unit)}`;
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

/** How much the weight moved from the first weigh-in to the latest, in the unit shown, to one decimal. Zero with one weigh-in. */
export function weightChange(summary: { first: WeighIn; latest: WeighIn }, unit: DistanceUnit): number {
  return Math.round((shownWeight(summary.latest.kg, unit) - shownWeight(summary.first.kg, unit)) * 10) / 10;
}

/** Whole days from `from` to `date`. Both are calendar days, so daylight saving does not shift the count. */
export function daysBetween(from: DateKey, date: DateKey): number {
  const [fy, fm, fd] = from.split("-").map(Number);
  const [y, m, d] = date.split("-").map(Number);
  return Math.round((Date.UTC(y, m - 1, d) - Date.UTC(fy, fm - 1, fd)) / 86_400_000);
}
