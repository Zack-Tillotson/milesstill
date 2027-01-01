"use client";

import { useState } from "react";
import { Stack } from "@mantine/core";
import { EmptyState, ErrorState, LoadingState, icons } from "@milesstill/core";
import { useUnits } from "@milesstill/identity";
import { dateKeyOf, type DateKey } from "@milesstill/shared";
import { useLiveValue } from "../../../hooks/useData";
import { useTrainingPorts } from "../../../TrainingProvider";
import { PlanProgressChart } from "../../../components/PlanProgressChart/PlanProgressChart";
import { PlanWeekStrip } from "../../../components/PlanWeekStrip/PlanWeekStrip";
import type { Plan, PlannedWorkout, RunLog } from "../../../model/records";
import { planWeekRows, progressSeries } from "../../../model/planProgress";
import { feelingByDate, type DayNotes } from "../../../model/notes";

export type PlanProgressSectionProps = {
  athleteId: string;
  plan: Plan | null | undefined;
  /** The week This week is showing. The strip marks it. */
  selectedWeekStart: DateKey;
  /** Shows a week in This week. The strip and This week are one navigation. */
  onSelectWeek: (weekStart: DateKey) => void;
};

// The athlete's progress over the whole plan (FR-010): the graph of planned against completed distance, and the plan's weeks
// in a strip. Choosing a week shows it in This week, where its workouts are. The strip runs to the end of the plan, so the
// weeks ahead can be looked at as well as the ones done.
export function PlanProgressSection({ athleteId, plan, selectedWeekStart, onSelectWeek }: PlanProgressSectionProps) {
  const { units } = useUnits();
  const ports = useTrainingPorts();
  const [today] = useState<DateKey>(() => dateKeyOf(new Date()));
  const range = plan ? { from: plan.startDate, to: plan.endDate } : null;
  const planKey = range ? `${range.from}|${range.to}` : "none";

  const workouts = useLiveValue<PlannedWorkout[]>(
    (onData, onError) => (range ? ports.plans.subscribeWorkouts(athleteId, range.from, range.to, onData, onError) : () => undefined),
    `plan-workouts|${athleteId}|${planKey}`,
  );
  const logs = useLiveValue<RunLog[]>(
    (onData, onError) => (range ? ports.logs.subscribeLogs(athleteId, range.from, range.to, onData, onError) : () => undefined),
    `plan-logs|${athleteId}|${planKey}`,
  );
  const notes = useLiveValue<Map<DateKey, DayNotes>>(
    (onData, onError) => (range ? ports.diary.subscribe(athleteId, range.from, range.to, onData, onError) : () => undefined),
    `plan-diary|${athleteId}|${planKey}`,
  );

  if (!plan || !range) {
    return (
      <EmptyState
        icon={<icons.progress size={40} weight="duotone" />}
        title="No plan yet"
        description="Your progress against the plan appears once you save one."
      />
    );
  }
  if (workouts.loading || logs.loading || notes.loading) return <LoadingState label="Loading your progress" />;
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
  const rows = planWeekRows(range, planned, done, today, { feelingByDate: feelingByDate(dayNotes, done), includeFuture: true });

  return (
    <Stack gap="lg">
      <PlanProgressChart series={series} showActual unit={units} label="Planned and completed distance over the plan" />
      <PlanWeekStrip rows={rows} selectedWeekStart={selectedWeekStart} onSelect={onSelectWeek} showActual unit={units} />
    </Stack>
  );
}
