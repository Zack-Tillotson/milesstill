// The status of each day in the week, as the week strip shows it (FR-008). Pure.
import type { DateKey } from "@milesstill/shared";
import { isRunWorkout, type PlannedWorkout, type RunLog, type StrengthSession } from "./records";
import { strengthDayStatus } from "./strength";
import { weekDays, weekStartOf } from "./week";

export const DAY_STATUSES = ["planned", "done", "missed", "rest", "today"] as const;
export type DayStatus = (typeof DAY_STATUSES)[number];

/**
 * One day's status. A logged run wins over everything, so a run logged early still reads as done.
 * Today reads "today" until a run is logged. Before today, a planned run with no log is missed.
 * A day with no run planned (including a rest workout) is a rest day. A day with only a strength workout is done by a
 * strength session, never by a run, and a strength session never changes the status of a day that has a run (D-123).
 */
export function dayStatusFor(
  date: DateKey,
  workouts: readonly PlannedWorkout[],
  logs: readonly RunLog[],
  today: DateKey,
  sessions: readonly Pick<StrengthSession, "date">[] = [],
): DayStatus {
  if (logs.some((log) => log.date === date)) return "done";
  const hasRun = workouts.some((workout) => workout.date === date && isRunWorkout(workout));
  const hasStrength = !hasRun && workouts.some((workout) => workout.date === date && workout.type === "strength");
  if (hasStrength && sessions.some((session) => session.date === date)) return "done";
  if (date === today) return "today";
  if (hasStrength) return strengthDayStatus(date, sessions, today);
  if (!hasRun) return "rest";
  return date < today ? "missed" : "planned";
}

/** The status of each day of a week. By default the week that contains `today`. */
export function weekStatusFor(
  workouts: readonly PlannedWorkout[],
  logs: readonly RunLog[],
  today: DateKey,
  days: readonly DateKey[] = weekDays(weekStartOf(today)),
  sessions: readonly Pick<StrengthSession, "date">[] = [],
): Record<DateKey, DayStatus> {
  const statuses: Record<DateKey, DayStatus> = {};
  for (const date of days) statuses[date] = dayStatusFor(date, workouts, logs, today, sessions);
  return statuses;
}
