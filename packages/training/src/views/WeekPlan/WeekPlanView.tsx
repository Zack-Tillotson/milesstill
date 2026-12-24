"use client";

import { useState } from "react";
import { ActionIcon, Button, Group, Stack, Text } from "@mantine/core";
import { EmptyState, ErrorState, LoadingState, PageHeader, WeekStrip, icons, type WeekDay } from "@milesstill/core";
import { useSession } from "@milesstill/identity";
import { dateKeyOf, type DateKey } from "@milesstill/shared";
import { useAsyncValue, useLiveValue } from "../../hooks/useData";
import { useStrengthSessions } from "../../hooks/useStrengthSessions";
import { useTrainingPorts } from "../../TrainingProvider";
import { weekStatusFor } from "../../model/status";
import { formatWeekRange, shiftWeek, weekdayLabel, weekDays, weekRange, weekStartOf } from "../../model/week";
import type { PlannedWorkout, RunLog } from "../../model/records";
import { DayDetail } from "./components/DayDetail";

export type WeekPlanViewProps = {
  /** The athlete whose week this is. Defaults to the signed-in user. A coach passes the athlete's id. */
  athleteId?: string;
  /** A coach's read-only view: no links to log or edit. */
  readOnly?: boolean;
  /** The link to log the run for a planned workout (FR-009). Not shown when readOnly. */
  logHref?: (workoutId: string) => string;
  /** The link to edit an existing run, from its `logRef` (see model/logRef.ts). */
  editLogHref?: (logRef: string) => string;
  /** The link to log or edit a strength session on a day (D-123). Not shown when readOnly. */
  strengthHref?: (date: DateKey, sessionId?: string) => string;
  /** The day to open on. Defaults to today. */
  initialDate?: DateKey;
};

function useToday(): DateKey {
  const [today] = useState(() => dateKeyOf(new Date()));
  return today;
}

// The athlete's week (FR-008): seven days with their status, the selected day's planned runs and logged runs,
// and the week before and after. Live, so a run logged on another device appears here.
export function WeekPlanView({ athleteId: athleteIdProp, readOnly = false, logHref, editLogHref, strengthHref, initialDate }: WeekPlanViewProps) {
  const ports = useTrainingPorts();
  const session = useSession();
  const athleteId = athleteIdProp ?? session.uid;
  const today = useToday();

  const [selected, setSelected] = useState<DateKey>(initialDate ?? today);
  const weekStart = weekStartOf(selected);
  const range = weekRange(weekStart);
  const days = weekDays(weekStart);

  const workouts = useLiveValue<PlannedWorkout[]>(
    (onData, onError) => ports.plans.subscribeWorkouts(athleteId, range.from, range.to, onData, onError),
    `workouts|${athleteId}|${range.from}`,
  );
  const logs = useLiveValue<RunLog[]>(
    (onData, onError) => ports.logs.subscribeLogs(athleteId, range.from, range.to, onData, onError),
    `logs|${athleteId}|${range.from}`,
  );
  // Strength is an extra: if it cannot be read, the week still shows the runs (see useStrengthSessions).
  const sessions = useStrengthSessions(athleteId, range, "weekplan");
  const plan = useAsyncValue(() => ports.plans.getActivePlan(athleteId), `plan|${athleteId}`);

  const loading = workouts.loading || logs.loading || sessions.loading || plan.loading;
  const failure = workouts.error ?? logs.error ?? plan.error;
  const retry = () => {
    workouts.retry();
    logs.retry();
    plan.retry();
  };

  const isCurrentWeek = weekStart === weekStartOf(today);
  // Moving a week keeps the same weekday selected.
  const moveWeek = (weeks: number) => setSelected((day) => shiftWeek(day, weeks));

  const header = (
    <PageHeader
      title={readOnly ? "Training week" : "This week"}
      description={plan.data ? plan.data.name : "No plan is assigned yet."}
      actions={
        <Group gap="xs" wrap="nowrap">
          <ActionIcon variant="default" size="lg" aria-label="Previous week" onClick={() => moveWeek(-1)}>
            <icons.back aria-hidden="true" size={18} weight="bold" />
          </ActionIcon>
          <Text fw={600} size="sm" style={{ minWidth: 96, textAlign: "center" }}>
            {formatWeekRange(weekStart)}
          </Text>
          <ActionIcon variant="default" size="lg" aria-label="Next week" onClick={() => moveWeek(1)}>
            <icons.forward aria-hidden="true" size={18} weight="bold" />
          </ActionIcon>
          {!isCurrentWeek ? (
            <Button variant="subtle" size="sm" onClick={() => setSelected(today)}>
              This week
            </Button>
          ) : null}
        </Group>
      }
    />
  );

  if (loading) {
    return (
      <Stack gap="md">
        {header}
        <LoadingState label="Loading your week" />
      </Stack>
    );
  }

  if (failure) {
    return (
      <Stack gap="md">
        {header}
        <ErrorState message="Your week could not be loaded. Check your connection and try again." onRetry={retry} />
      </Stack>
    );
  }

  const weekWorkouts = workouts.data ?? [];
  const weekLogs = logs.data ?? [];
  const noPlan = plan.data === null;

  if (noPlan && weekLogs.length === 0 && weekWorkouts.length === 0) {
    return (
      <Stack gap="md">
        {header}
        <EmptyState
          icon={<icons.plan size={40} weight="duotone" />}
          title="No plan assigned yet"
          description="Your coach has not assigned a plan. Runs you log still appear here."
        />
      </Stack>
    );
  }

  const weekSessions = sessions.sessions.filter((session) => days.includes(session.date));
  const statuses = weekStatusFor(weekWorkouts, weekLogs, today, days, weekSessions);
  const weekDaysForStrip: WeekDay[] = days.map((date) => ({
    date,
    label: weekdayLabel(date),
    status: statuses[date],
  }));
  const dayWorkouts = weekWorkouts.filter((w) => w.date === selected);
  const dayLogs = weekLogs.filter((l) => l.date === selected);

  return (
    <Stack gap="lg">
      {header}
      <WeekStrip days={weekDaysForStrip} selected={selected} onSelect={setSelected} ariaLabel="Days of this week" />
      <DayDetail
        athleteId={athleteId}
        date={selected}
        status={statuses[selected]}
        workouts={dayWorkouts}
        logs={dayLogs}
        sessions={weekSessions.filter((s) => s.date === selected)}
        readOnly={readOnly}
        logHref={logHref}
        editLogHref={editLogHref}
        strengthHref={strengthHref}
      />
    </Stack>
  );
}
