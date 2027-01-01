"use client";

import { useState } from "react";
import { Stack, Text, Title } from "@mantine/core";
import { ErrorState, LoadingState } from "@milesstill/core";
import { useSession } from "@milesstill/identity";
import { dateKeyOf, type DateKey } from "@milesstill/shared";
import { useLive } from "../../hooks/useLive";
import { drinkWeeks, drinkWindowStart } from "../../model/drinks";
import { useWellbeingPorts } from "../../WellbeingProvider";
import { DrinkLogForm } from "./components/DrinkLogForm";
import { DrinksChart } from "./components/DrinksChart";

export type DrinksViewProps = {
  /** The athlete. Defaults to the signed-in user. */
  athleteId?: string;
  /** How many weeks the chart reaches back, this week included. Defaults to twelve. */
  weeks?: number;
};

const DEFAULT_WEEKS = 12;

// Drinks logged per day, and charted by the week (FR-028). It is a secondary part of the diary, kept apart from training and from
// the diary entry: a count never changes an entry, and an entry never changes a count. The form can log any day in the weeks the
// chart shows, so the form and the chart read the same days.
export function DrinksView({ athleteId: athleteIdProp, weeks = DEFAULT_WEEKS }: DrinksViewProps) {
  const ports = useWellbeingPorts();
  const session = useSession();
  const athleteId = athleteIdProp ?? session.uid;
  const [today] = useState<DateKey>(() => dateKeyOf(new Date()));
  const from = drinkWindowStart(today, weeks);
  const drinks = useLive<Map<DateKey, number>>(
    (onData, onError) => ports.drinks.subscribe(athleteId, from, today, onData, onError),
    `drinks|${athleteId}|${from}|${today}`,
  );

  const counts = drinks.data ?? new Map<DateKey, number>();
  const weekly = drinkWeeks(counts, today, weeks);
  const loggedDays = weekly.reduce((sum, week) => sum + week.daysLogged, 0);

  return (
    <Stack gap="lg" component="section" aria-labelledby="drinks-heading">
      <Stack gap={4}>
        <Title order={2} size="h3" id="drinks-heading">
          Drinks
        </Title>
        <Text c="dimmed" size="sm">
          Log how many drinks you had on a day. It is kept apart from your training and your diary entries.
        </Text>
      </Stack>

      {drinks.loading ? (
        <LoadingState label="Loading your drinks" />
      ) : drinks.error ? (
        <ErrorState message="Your drinks could not be loaded. Check your connection and try again." onRetry={drinks.retry} />
      ) : (
        <>
          <DrinkLogForm counts={counts} from={from} today={today} onSave={(date, count) => ports.drinks.save(date, count)} />

          <Stack gap="xs">
            <Text fw={600} size="sm">
              {`Last ${weeks} weeks`}
            </Text>
            {loggedDays === 0 ? (
              <Text size="sm" c="dimmed">
                {`Nothing is logged in the last ${weeks} weeks yet.`}
              </Text>
            ) : (
              <>
                <Text size="xs" c="dimmed">
                  Each bar is seven days, labelled with the last day of the seven. A day you did not log counts as 0.
                </Text>
                <DrinksChart weeks={weekly} />
              </>
            )}
          </Stack>
        </>
      )}
    </Stack>
  );
}
