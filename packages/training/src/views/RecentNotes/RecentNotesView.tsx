"use client";

import { useState } from "react";
import { Paper, Stack, Text, Title } from "@mantine/core";
import { EmptyState, ErrorState, LoadingState, icons } from "@milesstill/core";
import { addDays, dateKeyOf, type DateKey } from "@milesstill/shared";
import { RunNotes } from "../../components/RunNotes/RunNotes";
import { useLiveValue } from "../../hooks/useData";
import { hasNotes, type DayNotes } from "../../model/notes";
import { formatDayMonth, weekdayLabel } from "../../model/week";
import { useTrainingPorts } from "../../TrainingProvider";

export type RecentNotesViewProps = {
  /** The athlete whose notes these are. */
  athleteId: string;
  /** How many days back to read, today included. Defaults to four weeks. */
  days?: number;
};

const DEFAULT_DAYS = 28;

// The athlete's notes from the last few weeks, newest first, as their coach reads them (FR-020): how each day felt, what the
// athlete wrote and any photos, including days with no run. Read only.
export function RecentNotesView({ athleteId, days = DEFAULT_DAYS }: RecentNotesViewProps) {
  const ports = useTrainingPorts();
  const [today] = useState<DateKey>(() => dateKeyOf(new Date()));
  const from = addDays(today, -(days - 1));
  const notes = useLiveValue<Map<DateKey, DayNotes>>(
    (onData, onError) => ports.notes.subscribe(athleteId, from, today, onData, onError),
    `recent-notes|${athleteId}|${from}|${today}`,
  );

  if (notes.loading) return <LoadingState label="Loading notes" />;
  if (notes.error) return <ErrorState message="The athlete's notes could not be loaded. Check your connection and try again." onRetry={notes.retry} />;

  const entries = [...(notes.data ?? new Map<DateKey, DayNotes>()).entries()].filter(([, value]) => hasNotes(value)).sort(([a], [b]) => b.localeCompare(a));

  return (
    <Stack gap="md" component="section" aria-labelledby="recent-notes-title">
      <Stack gap={4}>
        <Title order={2} size="h3" id="recent-notes-title">
          Notes
        </Title>
        <Text c="dimmed" size="sm">
          What the athlete wrote in the last {days} days, with how each day felt.
        </Text>
      </Stack>
      {entries.length === 0 ? (
        <EmptyState icon={<icons.feeling size={40} weight="duotone" />} title="No notes yet" description="The athlete has not written any in this time." />
      ) : (
        <Stack gap="sm" component="ul" style={{ listStyle: "none", padding: 0, margin: 0 }}>
          {entries.map(([day, value]) => (
            <li key={day}>
              <Paper withBorder p="md" radius="md">
                <RunNotes athleteId={athleteId} notes={value} title={`${weekdayLabel(day)} ${formatDayMonth(day)}`} />
              </Paper>
            </li>
          ))}
        </Stack>
      )}
    </Stack>
  );
}
