// Pace from a distance and a time (FR-009). Pure. Shown with Num, so the figures line up.
export type PaceUnit = "km" | "mi";

const METRES_PER_UNIT: Record<PaceUnit, number> = { km: 1000, mi: 1609.344 };

/** Seconds per kilometre (or mile). Null when there is no distance to divide by, or the inputs are not numbers. */
export function paceSecondsPerUnit(distanceMetres: number, durationSeconds: number, unit: PaceUnit = "km"): number | null {
  if (!Number.isFinite(distanceMetres) || !Number.isFinite(durationSeconds)) return null;
  if (distanceMetres <= 0 || durationSeconds < 0) return null;
  return durationSeconds / (distanceMetres / METRES_PER_UNIT[unit]);
}

/** "5:12 /km", or null when the pace cannot be worked out. */
export function formatPace(distanceMetres: number, durationSeconds: number, unit: PaceUnit = "km"): string | null {
  const seconds = paceSecondsPerUnit(distanceMetres, durationSeconds, unit);
  if (seconds === null) return null;
  const total = Math.round(seconds);
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  const secs = String(total % 60).padStart(2, "0");
  const clock = hours > 0 ? `${hours}:${String(minutes).padStart(2, "0")}:${secs}` : `${minutes}:${secs}`;
  return `${clock} /${unit}`;
}
