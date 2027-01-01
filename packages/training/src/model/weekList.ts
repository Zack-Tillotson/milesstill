// The week as a list of workouts, not days (FR-008). A day with nothing planned or logged has no entry. Pure.
import type { DateKey } from "@milesstill/shared";
import type { PlannedWorkout, RunLog, StrengthSession } from "./records";
import { dayStatusFor, type DayStatus } from "./status";
import { strengthDayStatus } from "./strength";

export type WeekEntry = {
  key: string;
  date: DateKey;
  /** The planned workout, or null for a run or a strength session logged on a day with nothing planned. */
  workout: PlannedWorkout | null;
  /** The runs logged on the day. They belong to the day's first workout. */
  logs: RunLog[];
  /** The strength sessions logged on the day (D-123). They belong to the day's first strength workout, or stand alone. */
  sessions: StrengthSession[];
  status: DayStatus;
};

/** True for an entry that is a strength workout, or a strength session on a day with no workout. Not a run. */
export function isStrengthEntry(entry: Pick<WeekEntry, "workout" | "logs" | "sessions">): boolean {
  return entry.workout?.type === "strength" || (entry.workout === null && entry.logs.length === 0 && entry.sessions.length > 0);
}

/**
 * The entries for `days`, in date order. Each planned workout is an entry, with the day's logged runs attached to the
 * first one. A run logged on a day with no workout is its own entry. A rest workout reads "rest" until a run is logged.
 * A strength workout is done by a strength session on its day, never by a run (D-123). A strength session on a day with
 * no strength workout is its own entry.
 */
export function weekEntries(
  workouts: readonly PlannedWorkout[],
  logs: readonly RunLog[],
  days: readonly DateKey[],
  today: DateKey,
  strength: readonly StrengthSession[] = [],
): WeekEntry[] {
  const entries: WeekEntry[] = [];
  for (const date of days) {
    const dayWorkouts = workouts.filter((workout) => workout.date === date);
    const dayLogs = logs.filter((log) => log.date === date);
    const daySessions = strength.filter((session) => session.date === date);
    const runWorkouts = dayWorkouts.filter((workout) => workout.type !== "strength");
    const strengthWorkouts = dayWorkouts.filter((workout) => workout.type === "strength");

    if (dayWorkouts.length === 0) {
      if (dayLogs.length > 0) entries.push({ key: `run-${date}`, date, workout: null, logs: dayLogs, sessions: [], status: "done" });
      if (daySessions.length > 0) entries.push({ key: `strength-${date}`, date, workout: null, logs: [], sessions: daySessions, status: "done" });
      continue;
    }

    runWorkouts.forEach((workout, index) => {
      const own = index === 0 ? dayLogs : [];
      const status: DayStatus =
        workout.type === "rest" && dayLogs.length === 0 ? "rest" : dayStatusFor(date, [workout], dayLogs, today);
      entries.push({ key: workout.id, date, workout, logs: own, sessions: [], status });
    });

    // A run logged on a day with only a strength workout is its own entry, as on any day with no run planned.
    if (runWorkouts.length === 0 && dayLogs.length > 0) {
      entries.push({ key: `run-${date}`, date, workout: null, logs: dayLogs, sessions: [], status: "done" });
    }

    strengthWorkouts.forEach((workout, index) => {
      const own = index === 0 ? daySessions : [];
      entries.push({ key: workout.id, date, workout, logs: [], sessions: own, status: strengthDayStatus(date, daySessions, today) });
    });

    // Sessions logged on a day whose only workouts are runs are their own entry.
    if (strengthWorkouts.length === 0 && daySessions.length > 0) {
      entries.push({ key: `strength-${date}`, date, workout: null, logs: [], sessions: daySessions, status: "done" });
    }
  }
  return entries;
}

/**
 * Splits a week's entries into the days before today, which are folded into a line, and today onward, which are shown.
 * The folded line counts what was done and what was missed among the earlier entries. Pure.
 */
export function foldEarlier(entries: readonly WeekEntry[], today: DateKey): { earlier: WeekEntry[]; upcoming: WeekEntry[]; done: number; missed: number } {
  const earlier = entries.filter((entry) => entry.date < today);
  const upcoming = entries.filter((entry) => entry.date >= today);
  return {
    earlier,
    upcoming,
    done: earlier.filter((entry) => entry.status === "done").length,
    missed: earlier.filter((entry) => entry.status === "missed").length,
  };
}
