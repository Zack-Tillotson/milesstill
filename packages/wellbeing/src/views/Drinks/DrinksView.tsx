"use client";

import { useState } from "react";
import { Stack, Text, Title } from "@mantine/core";
import { ErrorState, LoadingState } from "@milesstill/core";
import { useSession } from "@milesstill/identity";
import { dateKeyOf, type DateKey } from "@milesstill/shared";
import { useLive } from "../../hooks/useLive";
import { drinkWeeks, drinkWindowStart } from "../../model/drinks";
import { useWellbeingPorts } from "../../WellbeingProvider";
import { DrinksChart } from "./components/DrinksChart";

export type DrinksViewProps = {
  /** The athlete. Defaults to the signed-in user. */
  athleteId?: string;
  /** How many weeks the chart reaches back, this week included. Defaults to twelve. */
  weeks?: number;
};

const DEFAULT_WEEKS = 12;

// Drinks by the week (FR-028), charted from the check-in's daily entries. It only reads: a day's count is entered on the check-in,
// so the chart and the day it came from always agree.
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
    <Stack gap="sm" component="section" aria-labelledby="drinks-heading">
      <Title order={2} size="h3" id="drinks-heading">
        Drinks
      </Title>

      {drinks.loading ? (
        <LoadingState label="Loading your drinks" />
      ) : drinks.error ? (
        <ErrorState message="Your drinks could not be loaded. Check your connection and try again." onRetry={drinks.retry} />
      ) : loggedDays === 0 ? (
        <Text size="sm" c="dimmed">
          {`No drinks logged in the last ${weeks} weeks.`}
        </Text>
      ) : (
        <>
          <Text size="xs" c="dimmed">
            {`Last ${weeks} weeks, seven days to a bar. A day with nothing logged counts as 0.`}
          </Text>
          <DrinksChart weeks={weekly} />
        </>
      )}
    </Stack>
  );
}
