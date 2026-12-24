"use client";

import { useState } from "react";
import { Stack, Text } from "@mantine/core";
import { EmptyState, ErrorState, LoadingState, icons } from "@milesstill/core";
import { dateKeyOf, type DateKey } from "@milesstill/shared";
import { useLiveValue } from "../../../hooks/useData";
import { useStrengthSessions } from "../../../hooks/useStrengthSessions";
import { useTrainingPorts } from "../../../TrainingProvider";
import { PlanProgressChart } from "../../../components/PlanProgressChart/PlanProgressChart";
import { PlanWeekCalendar } from "../../../components/PlanWeekCalendar/PlanWeekCalendar";
import type { Plan, PlannedWorkout, RunLog } from "../../../model/records";
import { planWeekRows, progressSeries, type PlanWeekRow } from "../../../model/planProgress";
import { weekEntries } from "../../../model/weekList";
import { dayNotesFor, feelingByDate, type DayNotes } from "../../../model/notes";
import { weekDays } from "../../../model/week";
import { WeekEntryCard } from "./WeekEntryCard";
import { useUnits } from "@milesstill/identity";

export type PlanProgressSectionProps = {
  athleteId: string;
  plan: Plan | null | undefined;
  logHref?: (workoutId: string) => string;
  editLogHref?: (logRef: string) => string;
  strengthHref?: (date: DateKey, sessionId?: string) => string;
};

// The athlete's progress over the whole plan (FR-010): a graph of planned against completed distance by week, and a
// calendar of the weeks, latest first. Opening a week shows its workouts.
export function PlanProgressSection({ athleteId, plan, logHref, editLogHref, strengthHref }: PlanProgressSectionProps) {
  const { units } = useUnits();
  const ports = useTrainingPorts();
  const [today] = useState<DateKey>(() => dateKeyOf(new Date()));
  const range = plan ? { from: plan.startDate, to: plan.endDate } : null;

  const workouts = useLiveValue<PlannedWorkout[]>(
    (onData, onError) => (range ? ports.plans.subscribeWorkouts(athleteId, range.from, range.to, onData, onError) : () => undefined),
    `plan-workouts|${athleteId}|${plan?.id ?? "none"}`,
  );
  const logs = useLiveValue<RunLog[]>(
    (onData, onError) => (range ? ports.logs.subscribeLogs(athleteId, range.from, range.to, onData, onError) : () => undefined),
    `plan-logs|${athleteId}|${plan?.id ?? "none"}`,
  );

  const notes = useLiveValue<Map<DateKey, DayNotes>>(
    (onData, onError) => (range ? ports.notes.subscribe(athleteId, range.from, range.to, onData, onError) : () => undefined),
    `plan-notes|${athleteId}|${plan?.id ?? "none"}`,
  );
  // Strength is an extra: if it cannot be read, the progress still shows the runs (see useStrengthSessions).
  const sessions = useStrengthSessions(athleteId, range, "plan");

  if (!plan || !range) {
    return (
      <EmptyState
        icon={<icons.progress size={40} weight="duotone" />}
        title="No plan yet"
        description="Your progress against the plan appears once your coach assigns one."
      />
    );
  }
  if (workouts.loading || logs.loading || notes.loading || sessions.loading) return <LoadingState label="Loading your progress" />;
  if (workouts.error || logs.error || notes.error) {
    return (
      <ErrorState
        message="Your progress could not be loaded. Check your connection and try again."
        onRetry={() => {
          workouts.retry();
          logs.retry();
          notes.retry();
        }}
      />
    );
  }

  const planned = workouts.data ?? [];
  const done = logs.data ?? [];
  const series = progressSeries(range, planned, done, today);
  const dayNotes = notes.data ?? new Map<DateKey, DayNotes>();
  const rows = planWeekRows(range, planned, done, today, { feelingByDate: feelingByDate(dayNotes, done) });

  const renderWeek = (row: PlanWeekRow) => {
    const days = weekDays(row.weekStart);
    const weekPlanned = planned.filter((w) => days.includes(w.date));
    const weekDone = done.filter((l) => days.includes(l.date));
    const weekSessions = sessions.sessions.filter((s) => days.includes(s.date));
    const entries = weekEntries(weekPlanned, weekDone, days, today, weekSessions);
    if (entries.length === 0) return <Text c="dimmed">Nothing was planned for this week.</Text>;
    return (
      <Stack gap="md" pt="sm">
        {entries.map((entry) => (
          <WeekEntryCard
              athleteId={athleteId}
            key={entry.key}
            entry={entry}
            readOnly={!logHref}
            logHref={logHref}
            editLogHref={editLogHref}
            strengthHref={strengthHref}
            notes={dayNotesFor(entry.date, dayNotes, done)}
            onSaveNotes={logHref ? (value) => ports.notes.save(athleteId, entry.date, value) : undefined}
          />
        ))}
      </Stack>
    );
  };

  return (
    <Stack gap="lg">
      <PlanProgressChart series={series} showActual unit={units} label={`Planned and completed distance over ${plan.name}`} />
      <Stack gap="sm">
        <Text component="h3" fw={700} m={0}>
          By week
        </Text>
        <PlanWeekCalendar rows={rows} showActual unit={units} renderWeek={renderWeek} />
      </Stack>
    </Stack>
  );
}

