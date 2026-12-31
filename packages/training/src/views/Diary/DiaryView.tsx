"use client";

import { useState } from "react";
import { Button, Group, Stack, Text, Title, UnstyledButton } from "@mantine/core";
import { EmptyState, ErrorState, LoadingState, Num, icons } from "@milesstill/core";
import { useSession } from "@milesstill/identity";
import { addDays, dateKeyOf, type DateKey } from "@milesstill/shared";
import { useLiveValue } from "../../hooks/useData";
import { diaryRowsFor } from "../../model/diary";
import { hasNotes, type DayNotes } from "../../model/notes";
import { formatDayMonth, weekdayLabel } from "../../model/week";
import { useTrainingPorts } from "../../TrainingProvider";

export type DiaryViewProps = {
  /** The athlete. Defaults to the signed-in user. */
  athleteId?: string;
  /** How many days back the list reaches, today included. Defaults to twelve weeks. */
  days?: number;
  /** Opens a day in the editor, to read it or to write it. */
  onOpenDay: (date: DateKey) => void;
};

const DEFAULT_DAYS = 84;

// The training diary (FR-020): one entry a day, newest first. A row shows the day, how it felt, the start of what was written
// and the photo count, and opens that day in the editor. Today has its own button, so today's entry is one press away.
export function DiaryView({ athleteId: athleteIdProp, days = DEFAULT_DAYS, onOpenDay }: DiaryViewProps) {
  const ports = useTrainingPorts();
  const session = useSession();
  const athleteId = athleteIdProp ?? session.uid;
  const [today] = useState<DateKey>(() => dateKeyOf(new Date()));
  const from = addDays(today, -(days - 1));
  const entries = useLiveValue<Map<DateKey, DayNotes>>(
    (onData, onError) => ports.diary.subscribe(athleteId, from, today, onData, onError),
    `diary|${athleteId}|${from}|${today}`,
  );

  if (entries.loading) return <LoadingState label="Loading your diary" />;
  if (entries.error) {
    return <ErrorState message="Your diary could not be loaded. Check your connection and try again." onRetry={entries.retry} />;
  }

  const byDate = entries.data ?? new Map<DateKey, DayNotes>();
  const rows = diaryRowsFor(byDate);
  const todayWritten = hasNotes(byDate.get(today));

  return (
    <Stack gap="md" component="section" aria-labelledby="diary-list-heading">
      <Group justify="space-between" align="flex-end" wrap="wrap" gap="md">
        <Stack gap={4} style={{ flex: "1 1 240px" }}>
          <Title order={2} size="h3" id="diary-list-heading">
            Your entries
          </Title>
          <Text c="dimmed" size="sm">
            One entry a day, newest first. Open a day to read it or change it.
          </Text>
        </Stack>
        <Button onClick={() => onOpenDay(today)} style={{ flexShrink: 0 }}>
          {todayWritten ? "Open today's entry" : "Write today's entry"}
        </Button>
      </Group>

      {rows.length === 0 ? (
        <EmptyState icon={<icons.feeling size={40} weight="duotone" />} title="No entries yet" description="Write how today felt, and it will appear here." />
      ) : (
        <Stack gap={0} component="ul" style={{ listStyle: "none", padding: 0, margin: 0 }}>
          {rows.map((row) => (
            <li key={row.date} style={{ borderTop: "1px solid var(--milesstill-rule)" }}>
              <UnstyledButton onClick={() => onOpenDay(row.date)} style={{ display: "block", width: "100%", padding: "var(--mantine-spacing-sm) 0" }}>
                <Group justify="space-between" wrap="nowrap" gap="sm">
                  <Text fw={600} size="sm">
                    {weekdayLabel(row.date)} {formatDayMonth(row.date)}
                  </Text>
                  {row.feeling !== null ? (
                    <Text size="sm" c="dimmed">
                      Felt <Num>{row.feeling}</Num> of 10
                    </Text>
                  ) : null}
                </Group>
                {row.excerpt ? (
                  <Text size="sm" lineClamp={2}>
                    {row.excerpt}
                  </Text>
                ) : null}
                {row.photos > 0 ? (
                  <Text size="xs" c="dimmed">
                    {row.photos === 1 ? "1 photo" : `${row.photos} photos`}
                  </Text>
                ) : null}
              </UnstyledButton>
            </li>
          ))}
        </Stack>
      )}
    </Stack>
  );
}
