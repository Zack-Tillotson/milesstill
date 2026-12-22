// Pace from a distance and a time (FR-009). Pure. Shown with Num, so the figures line up.
import { metresToUnit, type DistanceUnit } from "@milesstill/core/units";

/** Pace is per the same unit as distance. */
export type PaceUnit = DistanceUnit;

/** Seconds per kilometer (or mile). Null when there is no distance to divide by, or the inputs are not numbers. */
export function paceSecondsPerUnit(distanceMetres: number, durationSeconds: number, unit: PaceUnit): number | null {
  if (!Number.isFinite(distanceMetres) || !Number.isFinite(durationSeconds)) return null;
  if (distanceMetres <= 0 || durationSeconds < 0) return null;
  return durationSeconds / metresToUnit(distanceMetres, unit);
}

/** "5:12 /km", or null when the pace cannot be worked out. */
export function formatPace(distanceMetres: number, durationSeconds: number, unit: PaceUnit): string | null {
  const seconds = paceSecondsPerUnit(distanceMetres, durationSeconds, unit);
  if (seconds === null) return null;
  const total = Math.round(seconds);
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  const secs = String(total % 60).padStart(2, "0");
  const clock = hours > 0 ? `${hours}:${String(minutes).padStart(2, "0")}:${secs}` : `${minutes}:${secs}`;
  return `${clock} /${unit}`;
}
