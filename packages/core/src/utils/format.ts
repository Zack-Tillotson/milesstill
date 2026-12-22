import { metresToUnit } from "./distance";

export type DistanceUnit = "km" | "mi";

/** The units an account can choose, miles first: the brand speaks in miles. */
export const DISTANCE_UNITS: readonly DistanceUnit[] = ["mi", "km"];

/** The unit when nobody has chosen one: an account with no setting, a signed-out visitor, the homepage. */
export const DEFAULT_UNIT: DistanceUnit = "mi";

/** The unit spelled out, for labels and descriptions: "Miles", "Kilometers". */
export function unitLabel(unit: DistanceUnit): string {
  return unit === "mi" ? "Miles" : "Kilometers";
}

/** The other unit, for a toggle. */
export function otherUnit(unit: DistanceUnit): DistanceUnit {
  return unit === "mi" ? "km" : "mi";
}

/** True for a value that is one of the two units. Use it when reading a stored or typed value. */
export function isDistanceUnit(value: unknown): value is DistanceUnit {
  return value === "mi" || value === "km";
}

/** Format a distance in meters in the athlete's unit, to one decimal place. "8.0 km", "5.0 mi". */
export function formatDistance(meters: number, unit: DistanceUnit): string {
  if (!Number.isFinite(meters) || meters < 0) throw new RangeError("meters must be a finite, non-negative number");
  return `${metresToUnit(meters, unit).toFixed(1)} ${unit}`;
}

/** Format a duration in seconds as "47:10", or "1:02:44" from one hour. */
export function formatDuration(totalSeconds: number): string {
  if (!Number.isFinite(totalSeconds) || totalSeconds < 0) throw new RangeError("seconds must be a finite, non-negative number");
  const s = Math.round(totalSeconds);
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  const mm = String(m).padStart(2, "0");
  const ss = String(sec).padStart(2, "0");
  return h > 0 ? `${h}:${mm}:${ss}` : `${m}:${ss}`;
}
