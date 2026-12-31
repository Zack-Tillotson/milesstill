"use client";

import { useState, type ReactNode } from "react";
import { Stack, Text, TextInput, Title } from "@mantine/core";
import { useSession } from "@milesstill/identity";
import { dateKeyOf, isDateKey, type DateKey } from "@milesstill/shared";
import { RunNotes } from "../../components/RunNotes/RunNotes";
import { useLiveValue } from "../../hooks/useData";
import type { DayNotes } from "../../model/notes";
import { formatLongDate } from "../../model/week";
import { useTrainingPorts } from "../../TrainingProvider";

export type DiaryDayViewProps = {
  /** The athlete. Defaults to the signed-in user. */
  athleteId?: string;
  /** The day to open on. Defaults to today. */
  initialDate?: DateKey;
  /** Shown under the day's entry: the injuries panel. The app passes it in, so this package does not import wellbeing. */
  injuries?: ReactNode;
};

// The editor for one day of the training diary (FR-020): how the day felt on a 1 to 10 scale, what the athlete wrote and any
// photos, for a day with a run or without one. The day can be changed to any day up to today. The app puts the injuries panel
// under the entry.
export function DiaryDayView({ athleteId: athleteIdProp, initialDate, injuries }: DiaryDayViewProps) {
  const ports = useTrainingPorts();
  const session = useSession();
  const athleteId = athleteIdProp ?? session.uid;
  const [today] = useState<DateKey>(() => dateKeyOf(new Date()));
  const [date, setDate] = useState<DateKey>(initialDate ?? today);
  const entry = useLiveValue<Map<DateKey, DayNotes>>(
    (onData, onError) => ports.diary.subscribe(athleteId, date, date, onData, onError),
    `diary-day|${athleteId}|${date}`,
  );
  const isToday = date === today;

  return (
    <Stack gap="xl" component="section" aria-labelledby="diary-day-heading">
      <Stack gap="lg">
        <Stack gap={4}>
          <Title order={2} size="h3" id="diary-day-heading">
            Diary entry
          </Title>
          <Text c="dimmed" size="sm">
            How the day felt, in your own words, with photos if you like.
          </Text>
        </Stack>

        <TextInput
          label="Day"
          type="date"
          value={date}
          max={today}
          onChange={(event) => {
            const next = event.currentTarget.value;
            if (isDateKey(next) && next <= today) setDate(next);
          }}
          maw={220}
        />

        {entry.error ? (
          <Text c="error" role="alert">
            Your diary could not be loaded. Check your connection and try again.
          </Text>
        ) : (
          // Keyed by the day, so choosing another day starts from that day's entry.
          <RunNotes
            key={date}
            athleteId={athleteId}
            notes={entry.data?.get(date) ?? {}}
            title={isToday ? "How you feel today" : `How you felt on ${formatLongDate(date)}`}
            emptyText="Add how you feel, and what the day was like."
            onSave={(value) => ports.diary.save(athleteId, date, value)}
          />
        )}
      </Stack>

      {injuries}
    </Stack>
  );
}
