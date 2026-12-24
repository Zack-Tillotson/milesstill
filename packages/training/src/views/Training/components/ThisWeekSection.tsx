"use client";

import { useState } from "react";
import { ActionIcon, Button, Group, Stack, Text, Title } from "@mantine/core";
import { EmptyState, ErrorState, LoadingState, icons } from "@milesstill/core";
import { useSession } from "@milesstill/identity";
import { dateKeyOf, type DateKey } from "@milesstill/shared";
import { useLiveValue } from "../../../hooks/useData";
import { useStrengthSessions } from "../../../hooks/useStrengthSessions";
import { useTrainingPorts } from "../../../TrainingProvider";
import type { PlannedWorkout, RunLog } from "../../../model/records";
import type { DayNotes } from "../../../model/notes";
import { dayNotesFor } from "../../../model/notes";
import { formatWeekRange, shiftWeek, weekDays, weekRange, weekStartOf } from "../../../model/week";
import { weekEntries } from "../../../model/weekList";
import { WeekEntryCard } from "./WeekEntryCard";

export type ThisWeekSectionProps = {
  athleteId?: string;
  readOnly?: boolean;
  logHref?: (workoutId: string) => string;
  editLogHref?: (logRef: string) => string;
  /** The link to log or edit a strength session on a day (D-123). Not shown when readOnly. */
  strengthHref?: (date: DateKey, sessionId?: string) => string;
  /** The day to open on. Defaults to today. */
  initialDate?: DateKey;
  /** Whether the athlete has a plan at all. A week with nothing in it reads differently without one. */
  hasPlan: boolean;
};

// The week's workouts as a list, in date order, with the week before and after (FR-008). Live, so a run logged on
// another device appears here. Days with nothing planned are not listed.
export function ThisWeekSection({ athleteId: athleteIdProp, readOnly = false, logHref, editLogHref, strengthHref, initialDate, hasPlan }: ThisWeekSectionProps) {
  const ports = useTrainingPorts();
  const session = useSession();
  const athleteId = athleteIdProp ?? session.uid;
  const [today] = useState<DateKey>(() => dateKeyOf(new Date()));
  const [anchor, setAnchor] = useState<DateKey>(initialDate ?? today);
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
    (onData, onError) => ports.notes.subscribe(athleteId, range.from, range.to, onData, onError),
    `notes|${athleteId}|${range.from}`,
  );

  const heading = (
    <Group justify="space-between" align="center" wrap="wrap" gap="sm">
      <Title order={2} id="this-week-heading" size="h2">
        This week
      </Title>
      <Group gap="xs" wrap="nowrap">
        <ActionIcon variant="default" size="lg" aria-label="Previous week" onClick={() => setAnchor((day) => shiftWeek(day, -1))}>
          <icons.back aria-hidden="true" size={18} weight="bold" />
        </ActionIcon>
        <Text fw={600} size="sm" style={{ minWidth: 96, textAlign: "center" }}>
          {formatWeekRange(weekStart)}
        </Text>
        <ActionIcon variant="default" size="lg" aria-label="Next week" onClick={() => setAnchor((day) => shiftWeek(day, 1))}>
          <icons.forward aria-hidden="true" size={18} weight="bold" />
        </ActionIcon>
        {!isCurrentWeek ? (
          <Button variant="subtle" size="sm" onClick={() => setAnchor(today)}>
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
          title="No plan assigned yet"
          description="Your coach has not assigned a plan. Runs you log still appear here."
        />
      );
    } else {
      body = (
        <Stack component="ul" gap="md" style={{ listStyle: "none", padding: 0, margin: 0 }}>
          {entries.map((entry) => (
            <li key={entry.key}>
              <WeekEntryCard
              athleteId={athleteId}
                entry={entry}
                readOnly={readOnly}
                logHref={logHref}
                editLogHref={editLogHref}
                strengthHref={strengthHref}
                notes={dayNotesFor(entry.date, dayNotes, dayLogs)}
                onSaveNotes={readOnly ? undefined : (value) => ports.notes.save(athleteId, entry.date, value)}
              />
            </li>
          ))}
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
