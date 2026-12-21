import type { DistanceUnit } from "./format";

export const METRES_PER_KM = 1000;
export const METRES_PER_MILE = 1609.344;

const metresPerUnit: Record<DistanceUnit, number> = { km: METRES_PER_KM, mi: METRES_PER_MILE };

/** Convert metres to a value in the given unit. Not rounded. */
export function metresToUnit(metres: number, unit: DistanceUnit): number {
  return metres / metresPerUnit[unit];
}

/** Convert a value in the given unit to metres, rounded to 0.1 m so float noise never reaches storage. */
export function unitToMetres(value: number, unit: DistanceUnit): number {
  return Math.round(value * metresPerUnit[unit] * 10) / 10;
}

/** The number to show in a distance input: converted, then rounded to two decimal places. Null stays null. */
export function distanceInputValue(metres: number | null, unit: DistanceUnit): number | null {
  if (metres === null) return null;
  return Math.round(metresToUnit(metres, unit) * 100) / 100;
}
