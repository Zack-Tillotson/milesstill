import { formatDistance, formatDuration, type DistanceUnit } from "@milesstill/core";
import { isDateKey } from "@milesstill/shared";
import { zoneLabel } from "../../../model/labels";
import type { EditorWorkout } from "../../../model/planForm";
import { formatDayMonth, weekdayLabel } from "../../../model/week";

/** The distance, time and zone of a workout, in words, for example "5.0 mi", "45:00", "Z2 Easy". */
export function workoutFigures(workout: Pick<EditorWorkout, "distanceMetres" | "durationSeconds" | "zone">, unit: DistanceUnit): string[] {
  const parts: string[] = [];
  if (workout.distanceMetres !== null) parts.push(formatDistance(workout.distanceMetres, unit));
  if (workout.durationSeconds !== null) parts.push(formatDuration(workout.durationSeconds));
  if (workout.zone !== null) parts.push(zoneLabel(workout.zone));
  return parts;
}

/** "Mon 14 Dec", or "No date" when the date is not a real day (the form may hold text while it is being typed). */
export function dayLabel(date: string): string {
  return isDateKey(date) ? `${weekdayLabel(date)} ${formatDayMonth(date)}` : "No date";
}
