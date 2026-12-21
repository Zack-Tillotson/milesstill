import { METRES_PER_MILE } from "./distance";

export type DistanceUnit = "km" | "mi";

/** Format a distance in metres in the athlete's unit, to one decimal place. "8.0 km", "5.0 mi". */
export function formatDistance(metres: number, unit: DistanceUnit): string {
  if (!Number.isFinite(metres) || metres < 0) throw new RangeError("metres must be a finite, non-negative number");
  const value = unit === "km" ? metres / 1000 : metres / METRES_PER_MILE;
  return `${value.toFixed(1)} ${unit}`;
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
