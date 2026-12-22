// The race's distance and goal pace, and the unit they are shown in (D-120). Pure.
// Stored in metres and in seconds per kilometre, whatever unit the athlete types in or the race is shown in.
import { METRES_PER_MILE, formatDistance, type DistanceUnit } from "@milesstill/core/units";

const METRES_PER_KM = 1000;

/** Seconds per kilometre, from a pace typed per mile or per kilometre. Rounded to a whole second. */
export function paceToSecondsPerKm(secondsPerUnit: number, unit: DistanceUnit): number {
  return Math.round(unit === "mi" ? (secondsPerUnit * METRES_PER_KM) / METRES_PER_MILE : secondsPerUnit);
}

/** Seconds per mile or per kilometre, from the stored seconds per kilometre. Rounded to a whole second. */
export function paceForUnit(secondsPerKm: number, unit: DistanceUnit): number {
  return Math.round(unit === "mi" ? (secondsPerKm * METRES_PER_MILE) / METRES_PER_KM : secondsPerKm);
}

/** "8:22 /mi" or "5:12 /km": the goal pace in the unit the race is shown in. */
export function formatGoalPace(secondsPerKm: number, unit: DistanceUnit): string {
  const total = paceForUnit(secondsPerKm, unit);
  const minutes = Math.floor(total / 60);
  const seconds = String(total % 60).padStart(2, "0");
  return `${minutes}:${seconds} /${unit}`;
}

export type RaceFigure = { term: string; value: string };

/** The figures to show for a race, in the unit it is shown in. Empty when the race has neither. */
export function raceFigures(
  race: { goalDistanceMetres?: number; goalPaceSecondsPerKm?: number },
  unit: DistanceUnit,
): RaceFigure[] {
  const figures: RaceFigure[] = [];
  if (race.goalDistanceMetres !== undefined) figures.push({ term: "Distance", value: formatDistance(race.goalDistanceMetres, unit) });
  if (race.goalPaceSecondsPerKm !== undefined) figures.push({ term: "Goal pace", value: formatGoalPace(race.goalPaceSecondsPerKm, unit) });
  return figures;
}

export const MAX_GOAL_DISTANCE_METRES = 1_000_000;
export const MAX_GOAL_PACE_SECONDS_PER_KM = 3600;
