import { formatDistance, formatDuration } from "@milestill/core";
import { isDateKey } from "@milestill/shared";
import { zoneLabel } from "../../../model/labels";
import type { EditorWorkout } from "../../../model/planForm";
import { formatDayMonth, weekdayLabel } from "../../../model/week";

/** The distance, time and zone of a workout, in words, for example "8.0 km", "45:00", "Z2 Easy". */
export function workoutFigures(workout: Pick<EditorWorkout, "distanceMetres" | "durationSeconds" | "zone">): string[] {
  const parts: string[] = [];
  if (workout.distanceMetres !== null) parts.push(formatDistance(workout.distanceMetres, "km"));
  if (workout.durationSeconds !== null) parts.push(formatDuration(workout.durationSeconds));
  if (workout.zone !== null) parts.push(zoneLabel(workout.zone));
  return parts;
}

/** "Mon 14 Dec", or "No date" when the date is not a real day (the form may hold text while it is being typed). */
export function dayLabel(date: string): string {
  return isDateKey(date) ? `${weekdayLabel(date)} ${formatDayMonth(date)}` : "No date";
}
