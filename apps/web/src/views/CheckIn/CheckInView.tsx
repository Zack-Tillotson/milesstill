"use client";

import { useState } from "react";
import { ActionIcon, Button, Group, Stack, Text, TextInput, Title, UnstyledButton } from "@mantine/core";
import { Num, PageHeader, feelingCaption, icons } from "@milesstill/core";
import { useSession } from "@milesstill/identity";
import { addDays, dateKeyOf, isDateKey, type DateKey } from "@milesstill/shared";
import { diaryRowsFor, formatDayMonth, useTrainingPorts, weekdayLabel, type DayNotes, type DiaryRow } from "@milesstill/training";
import { DrinksView, InjuriesView, InjuryDetailView, WeightView } from "@milesstill/wellbeing";
import { CheckInDay } from "./components/CheckInDay";
import { useSubscription } from "./useSubscription";

/** How many days back the recent list reaches, today included. */
const RECENT_DAYS = 14;

// The check-in (FR-020, FR-021, FR-028, FR-029): one page for a day. The day's form is at the top, with one Save for the diary,
// the drinks and the weight. The days before it that have an entry are listed, and the injuries and the trends follow. An
// injury opens in place, as before. Choosing a day, with the arrows or the date, moves the form to that day.
export function CheckInView() {
  const session = useSession();
  const athleteId = session.uid;
  const training = useTrainingPorts();
  const [today] = useState<DateKey>(() => dateKeyOf(new Date()));
  const [day, setDay] = useState<DateKey>(today);
  // An injury opened from the list takes the page's place. It is not in the address, because a static page cannot name every injury.
  const [injuryId, setInjuryId] = useState<string | null>(null);

  const recentFrom = addDays(today, -(RECENT_DAYS - 1));
  const recent = useSubscription<Map<DateKey, DayNotes>>(
    (onData, onError) => training.diary.subscribe(athleteId, recentFrom, today, onData, onError),
    `check-in-recent|${athleteId}|${recentFrom}|${today}`,
  );

  if (injuryId !== null) {
    return (
      <Stack gap="xl">
        <PageHeader title="Check-in" />
        <InjuryDetailView injuryId={injuryId} onBack={() => setInjuryId(null)} />
      </Stack>
    );
  }

  return (
    <Stack gap="xl">
      <PageHeader title="Check-in" description="One entry a day: how it felt, notes, photos, drinks and weight." />

      <DayStepper day={day} today={today} onChange={setDay} />

      {/* Keyed by the day, so each day starts from its own stored values. */}
      <CheckInDay key={day} day={day} today={today} />

      <RecentDays
        rows={diaryRowsFor(recent.data ?? new Map())}
        loading={recent.data === undefined && recent.error === undefined}
        error={recent.error !== undefined}
        today={today}
        selected={day}
        onSelect={setDay}
      />

      <InjuriesView onSelect={setInjuryId} />

      <DrinksView />
      <WeightView />
    </Stack>
  );
}

// The day the form is on: back and forward one day, or a date typed or picked. Nothing after today can be chosen.
function DayStepper({ day, today, onChange }: { day: DateKey; today: DateKey; onChange: (day: DateKey) => void }) {
  return (
    <Stack gap="xs">
      <Group gap="xs" wrap="nowrap" align="center">
        <ActionIcon variant="default" size="lg" aria-label="Previous day" onClick={() => onChange(addDays(day, -1))}>
          <icons.back aria-hidden="true" size={18} weight="bold" />
        </ActionIcon>
        <TextInput
          type="date"
          aria-label="Day"
          value={day}
          max={today}
          onChange={(event) => {
            const next = event.currentTarget.value;
            if (isDateKey(next) && next <= today) onChange(next);
          }}
          w={180}
        />
        <ActionIcon variant="default" size="lg" aria-label="Next day" disabled={day >= today} onClick={() => onChange(addDays(day, 1))}>
          <icons.forward aria-hidden="true" size={18} weight="bold" />
        </ActionIcon>
      </Group>
      {day !== today ? (
        <Button variant="subtle" size="compact-sm" onClick={() => onChange(today)} style={{ alignSelf: "flex-start" }}>
          Back to today
        </Button>
      ) : null}
    </Stack>
  );
}

// The days in the last fortnight that have an entry, newest first. Choosing one moves the form to it. A fortnight with no entries
// shows nothing here: the form above already says what to do.
function RecentDays({
  rows,
  loading,
  error,
  today,
  selected,
  onSelect,
}: {
  rows: DiaryRow[];
  loading: boolean;
  error: boolean;
  today: DateKey;
  selected: DateKey;
  onSelect: (day: DateKey) => void;
}) {
  if (error) {
    return (
      <Text c="error" role="alert">
        Your recent days could not be loaded. Check your connection and try again.
      </Text>
    );
  }
  if (loading || rows.length === 0) return null;

  return (
    <Stack gap="xs" component="section" aria-labelledby="recent-days-heading">
      <Title order={2} size="h3" id="recent-days-heading">
        Recent days
      </Title>
      <Stack gap={0} component="ul" style={{ listStyle: "none", padding: 0, margin: 0 }}>
        {rows.map((row) => (
          <li key={row.date} style={{ borderTop: "1px solid var(--milesstill-rule)" }}>
            <UnstyledButton
              onClick={() => onSelect(row.date)}
              aria-pressed={row.date === selected}
              aria-label={`${row.date === today ? "Today" : `${weekdayLabel(row.date)} ${formatDayMonth(row.date)}`}${row.feeling !== null ? `, ${feelingCaption(row.feeling)}` : ""}`}
              style={{ display: "block", width: "100%", padding: "var(--mantine-spacing-sm) 0" }}
            >
              <Group justify="space-between" wrap="nowrap" gap="sm">
                <Text fw={row.date === selected ? 700 : 600} size="sm">
                  {row.date === today ? "Today" : `${weekdayLabel(row.date)} ${formatDayMonth(row.date)}`}
                </Text>
                {row.feeling !== null ? (
                  <Text size="sm" c="dimmed">
                    <Num>{feelingCaption(row.feeling)}</Num>
                  </Text>
                ) : null}
              </Group>
              {row.excerpt ? (
                <Text size="sm" c="dimmed" lineClamp={2}>
                  {row.excerpt}
                </Text>
              ) : null}
            </UnstyledButton>
          </li>
        ))}
      </Stack>
    </Stack>
  );
}
