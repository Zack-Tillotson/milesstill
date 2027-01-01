"use client";

import { useState } from "react";
import { ActionIcon, Button, Group, Stack, Text, Title } from "@mantine/core";
import { EmptyState, ErrorState, LoadingState, icons } from "@milesstill/core";
import { useSession, useUnits } from "@milesstill/identity";
import { dateKeyOf, type DateKey } from "@milesstill/shared";
import { feelingsText, weekSummaryText } from "../../../components/PlanWeekStrip/PlanWeekStrip";
import { useLiveValue } from "../../../hooks/useData";
import { useStrengthSessions } from "../../../hooks/useStrengthSessions";
import { useTrainingPorts } from "../../../TrainingProvider";
import type { PlannedWorkout, RunLog } from "../../../model/records";
import { feelingByDate, type DayNotes } from "../../../model/notes";
import { dayNotesFor } from "../../../model/notes";
import { planWeekRows } from "../../../model/planProgress";
import { formatWeekRange, shiftWeek, weekDays, weekRange, weekStartOf } from "../../../model/week";
import { foldEarlier, weekEntries, type WeekEntry } from "../../../model/weekList";
import { WeekEntryCard } from "./WeekEntryCard";

export type ThisWeekSectionProps = {
  /** Opens a workout in full (`/app/workout/`). */
  detailHref?: (workoutId: string) => string;
  /** The link to log or edit a strength session on a day (D-123). */
  strengthHref?: (date: DateKey, sessionId?: string) => string;
  /** The day whose week is shown. The parent owns it, so the plan's week strip can move it too. */
  anchor: DateKey;
  onAnchorChange: (day: DateKey) => void;
  /** Whether the athlete has a plan at all. A week with nothing in it reads differently without one. */
  hasPlan: boolean;
};

// The week's workouts as a list, in date order, with the week before and after (FR-008). On the current week the days
// before today fold into one line, so today and what is coming up are first; the line opens them. Live, so a run logged on
// another device appears here. Days with nothing planned are not listed.
export function ThisWeekSection({ detailHref, strengthHref, anchor, onAnchorChange, hasPlan }: ThisWeekSectionProps) {
  const ports = useTrainingPorts();
  const session = useSession();
  const { units } = useUnits();
  const athleteId = session.uid;
  const [today] = useState<DateKey>(() => dateKeyOf(new Date()));
  const [showEarlier, setShowEarlier] = useState(false);
  const weekStart = weekStartOf(anchor);
  const range = weekRange(weekStart);
  const isCurrentWeek = weekStart === weekStartOf(today);

  const workouts = useLiveValue<PlannedWorkout[]>(
    (onData, onError) => ports.plans.subscribeWorkouts(athleteId, range.from, range.to, onData, onError),
    `workouts|${athleteId}|${range.from}`,
  );
  const logs = useLiveValue<RunLog[]>(
    (onData, onError) => ports.logs.subscribeLogs(athleteId, range.from, range.to, onData, onError),
    `logs|${athleteId}|${range.from}`,
  );
  // Strength is an extra: if it cannot be read, the week still shows the runs (see useStrengthSessions).
  const sessions = useStrengthSessions(athleteId, range, "week");
  const notes = useLiveValue<Map<DateKey, DayNotes>>(
    (onData, onError) => ports.diary.subscribe(athleteId, range.from, range.to, onData, onError),
    `diary|${athleteId}|${range.from}`,
  );

  const heading = (
    <Group justify="space-between" align="center" wrap="wrap" gap="sm">
      <Title order={2} id="this-week-heading" size="h2">
        This week
      </Title>
      <Group gap="xs" wrap="nowrap">
        <ActionIcon variant="default" size="lg" aria-label="Previous week" onClick={() => onAnchorChange(shiftWeek(anchor, -1))}>
          <icons.back aria-hidden="true" size={18} weight="bold" />
        </ActionIcon>
        <Text fw={600} size="sm" style={{ minWidth: 96, textAlign: "center" }}>
          {formatWeekRange(weekStart)}
        </Text>
        <ActionIcon variant="default" size="lg" aria-label="Next week" onClick={() => onAnchorChange(shiftWeek(anchor, 1))}>
          <icons.forward aria-hidden="true" size={18} weight="bold" />
        </ActionIcon>
        {!isCurrentWeek ? (
          <Button variant="subtle" size="sm" onClick={() => onAnchorChange(today)}>
            Back to this week
          </Button>
        ) : null}
      </Group>
    </Group>
  );

  let body;
  if (workouts.loading || logs.loading || notes.loading || sessions.loading) {
    body = <LoadingState label="Loading your week" />;
  } else if (workouts.error || logs.error || notes.error) {
    body = (
      <ErrorState
        message="Your week could not be loaded. Check your connection and try again."
        onRetry={() => {
          workouts.retry();
          logs.retry();
          notes.retry();
        }}
      />
    );
  } else {
    const dayLogs = logs.data ?? [];
    const dayNotes = notes.data ?? new Map<DateKey, DayNotes>();
    const entries = weekEntries(workouts.data ?? [], dayLogs, weekDays(weekStart), today, sessions.sessions);
    if (entries.length === 0) {
      body = hasPlan ? (
        <Text c="dimmed">Nothing is planned for this week.</Text>
      ) : (
        <EmptyState
          icon={<icons.plan size={40} weight="duotone" />}
          title="No plan yet"
          description="Make your plan on the Plan page. Runs you log still appear here."
        />
      );
    } else {
      // Only the current week folds. A past week is read whole, and a week ahead has no earlier days to fold.
      const folded = isCurrentWeek ? foldEarlier(entries, today) : null;
      const folding = folded !== null && folded.earlier.length > 0 && !showEarlier;
      const shown: WeekEntry[] = folding ? folded.upcoming : entries;
      // The week in one line: what was planned, and for a week that has started, what was done.
      const row = hasPlan ? planWeekRows(range, workouts.data ?? [], dayLogs, today, { feelingByDate: feelingByDate(dayNotes, dayLogs), includeFuture: true }).find((r) => r.weekStart === weekStart) : undefined;
      const started = weekStart <= weekStartOf(today);
      body = (
        <Stack gap="md">
          {row && (row.planned > 0 || row.completed > 0) ? (
            <Text size="sm" c="dimmed">
              {weekSummaryText(row, started, units)}
              {started && row.feelingCount > 0 ? `. ${feelingsText(row)}` : ""}
            </Text>
          ) : null}
          {folded && folded.earlier.length > 0 ? (
            <Group gap="sm" wrap="wrap" align="center">
              <Text size="sm" c="dimmed">
                Earlier this week: {folded.done} done, {folded.missed} missed
              </Text>
              <Button variant="subtle" size="compact-sm" aria-expanded={showEarlier} onClick={() => setShowEarlier((open) => !open)}>
                {showEarlier ? "Hide earlier days" : "Show earlier days"}
              </Button>
            </Group>
          ) : null}
          {shown.length === 0 ? (
            <Text c="dimmed">Nothing else is planned for the rest of this week.</Text>
          ) : (
            <Stack component="ul" gap="md" style={{ listStyle: "none", padding: 0, margin: 0 }}>
              {shown.map((entry) => (
                <li key={entry.key}>
                  <WeekEntryCard entry={entry} detailHref={detailHref} strengthHref={strengthHref} notes={dayNotesFor(entry.date, dayNotes, dayLogs)} />
                </li>
              ))}
            </Stack>
          )}
        </Stack>
      );
    }
  }

  return (
    <Stack component="section" gap="md" aria-labelledby="this-week-heading">
      {heading}
      {body}
    </Stack>
  );
}
