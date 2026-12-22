"use client";

import { useState } from "react";
import { Stack, Text, TextInput, Title, UnstyledButton } from "@mantine/core";
import { Num } from "@milesstill/core";
import { useSession } from "@milesstill/identity";
import { addDays, dateKeyOf, isDateKey, type DateKey } from "@milesstill/shared";
import { RunNotes } from "../../components/RunNotes/RunNotes";
import { useLiveValue } from "../../hooks/useData";
import { hasNotes, type DayNotes } from "../../model/notes";
import { formatDayMonth, formatLongDate, weekdayLabel } from "../../model/week";
import { useTrainingPorts } from "../../TrainingProvider";

export type DayCheckInViewProps = {
  /** The athlete. Defaults to the signed-in user. */
  athleteId?: string;
  /** The day to open on. Defaults to today. */
  initialDate?: DateKey;
};

/** How many days back the list of recent notes reaches. */
const RECENT_DAYS = 14;
const PREVIEW_LENGTH = 90;

function preview(text: string): string {
  const flat = text.replace(/\s+/g, " ").trim();
  return flat.length > PREVIEW_LENGTH ? `${flat.slice(0, PREVIEW_LENGTH - 1)}…` : flat;
}

function summaryOf(notes: DayNotes): string {
  const parts: string[] = [];
  if (notes.feeling !== undefined) parts.push(`Felt ${notes.feeling} of 10`);
  const count = notes.attachments?.length ?? 0;
  if (count > 0) parts.push(count === 1 ? "1 photo" : `${count} photos`);
  if (notes.comment) parts.push(preview(notes.comment));
  return parts.join(". ");
}

// The athlete's check-in note for a day (FR-020): how they feel on a 1 to 10 scale, a note and photos, for a day with a run
// or without one. It is how they tell their coach something outside a workout. The coach reads it. Below are the recent
// days that have a note, so an earlier one can be opened and changed.
export function DayCheckInView({ athleteId: athleteIdProp, initialDate }: DayCheckInViewProps) {
  const ports = useTrainingPorts();
  const session = useSession();
  const athleteId = athleteIdProp ?? session.uid;
  const [today] = useState<DateKey>(() => dateKeyOf(new Date()));
  const [date, setDate] = useState<DateKey>(initialDate ?? today);
  // The range covers the recent list and the chosen day, which may be older.
  const recentFrom = addDays(today, -(RECENT_DAYS - 1));
  const from = date < recentFrom ? date : recentFrom;
  const notes = useLiveValue<Map<DateKey, DayNotes>>(
    (onData, onError) => ports.notes.subscribe(athleteId, from, today, onData, onError),
    `check-in|${athleteId}|${from}|${today}`,
  );

  const byDate = notes.data ?? new Map<DateKey, DayNotes>();
  const recent = [...byDate.entries()]
    .filter(([day, value]) => day >= recentFrom && day <= today && hasNotes(value))
    .sort(([a], [b]) => b.localeCompare(a));
  const isToday = date === today;

  return (
    <Stack gap="lg" component="section" aria-labelledby="check-in-heading">
      <Stack gap={4}>
        <Title order={2} size="h3" id="check-in-heading">
          How you feel
        </Title>
        <Text c="dimmed" size="sm">
          Say how you feel, with a note and photos if you like. Your coach can see it.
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

      {notes.error ? (
        <Text c="error" role="alert">
          Your notes could not be loaded. Check your connection and try again.
        </Text>
      ) : (
        // Keyed by the day, so choosing another day starts from that day's notes.
        <RunNotes
          key={date}
          athleteId={athleteId}
          notes={byDate.get(date) ?? {}}
          title={isToday ? "How you feel today" : `How you felt on ${formatLongDate(date)}`}
          emptyText="Add how you feel, or a note for your coach."
          onSave={(value) => ports.notes.save(athleteId, date, value)}
        />
      )}

      {recent.length > 0 ? (
        <Stack gap="xs" component="section" aria-labelledby="recent-notes-heading">
          <Title order={3} size="h4" id="recent-notes-heading">
            Recent notes
          </Title>
          <Stack gap={0} component="ul" style={{ listStyle: "none", padding: 0, margin: 0 }}>
            {recent.map(([day, value]) => (
              <li key={day} style={{ borderTop: "1px solid var(--milesstill-rule)" }}>
                <UnstyledButton
                  onClick={() => setDate(day)}
                  aria-pressed={day === date}
                  style={{ display: "block", width: "100%", padding: "var(--mantine-spacing-sm) 0" }}
                >
                  <Text fw={day === date ? 700 : 600} size="sm">
                    {weekdayLabel(day)} {formatDayMonth(day)}
                  </Text>
                  <Text size="sm" c="dimmed" lineClamp={2}>
                    <Num>{summaryOf(value)}</Num>
                  </Text>
                </UnstyledButton>
              </li>
            ))}
          </Stack>
        </Stack>
      ) : null}
    </Stack>
  );
}
