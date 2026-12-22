// The week as a list of workouts, not days (FR-008). A day with nothing planned or logged has no entry. Pure.
import type { DateKey } from "@milesstill/shared";
import type { PlannedWorkout, RunLog } from "./records";
import { dayStatusFor, type DayStatus } from "./status";

export type WeekEntry = {
  key: string;
  date: DateKey;
  /** The planned workout, or null for a run logged on a day with nothing planned. */
  workout: PlannedWorkout | null;
  /** The runs logged on the day. They belong to the day's first workout. */
  logs: RunLog[];
  status: DayStatus;
};

/**
 * The entries for `days`, in date order. Each planned workout is an entry, with the day's logged runs attached to the
 * first one. A run logged on a day with no workout is its own entry. A rest workout reads "rest" until a run is logged.
 */
export function weekEntries(
  workouts: readonly PlannedWorkout[],
  logs: readonly RunLog[],
  days: readonly DateKey[],
  today: DateKey,
): WeekEntry[] {
  const entries: WeekEntry[] = [];
  for (const date of days) {
    const dayWorkouts = workouts.filter((workout) => workout.date === date);
    const dayLogs = logs.filter((log) => log.date === date);

    if (dayWorkouts.length === 0) {
      if (dayLogs.length > 0) entries.push({ key: `run-${date}`, date, workout: null, logs: dayLogs, status: "done" });
      continue;
    }

    dayWorkouts.forEach((workout, index) => {
      const own = index === 0 ? dayLogs : [];
      const status: DayStatus =
        workout.type === "rest" && dayLogs.length === 0 ? "rest" : dayStatusFor(date, [workout], dayLogs, today);
      entries.push({ key: workout.id, date, workout, logs: own, status });
    });
  }
  return entries;
}
