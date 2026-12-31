import { Paper, Stack, Text, Title } from "@mantine/core";
import type { DateKey } from "@milesstill/shared";
import { countdownText, daysBetween } from "../../model/countdown";
import { formatLongDate } from "../../model/week";

/** The race the countdown counts to. Its date is the end of the plan (ADR-027). */
export type RaceSummary = { name: string; date: DateKey };

export type RaceCountdownProps = {
  /** The owner's race, or null when none is saved yet. */
  race: RaceSummary | null;
  /** Today's date, passed in so the count is the same wherever it is drawn. */
  today: DateKey;
};

// The days to the owner's race, in words. It only shows what it is given: the Race Day data is read by the app.
export function RaceCountdown({ race, today }: RaceCountdownProps) {
  if (!race) {
    return (
      <Text c="dimmed" size="sm">
        No race saved yet. Save your race to count down to it.
      </Text>
    );
  }
  return (
    <Paper withBorder p="md" radius="md">
      <Stack gap={4}>
        <Title order={2} size="h3">
          {countdownText(race.name, daysBetween(today, race.date))}
        </Title>
        <Text size="sm" c="dimmed">
          {formatLongDate(race.date)}
        </Text>
      </Stack>
    </Paper>
  );
}
