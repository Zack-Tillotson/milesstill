"use client";

import { useState } from "react";
import { Stack, Text, Title } from "@mantine/core";
import { ErrorState, LoadingState } from "@milesstill/core";
import { useSession } from "@milesstill/identity";
import { dateKeyOf, type DateKey } from "@milesstill/shared";
import { useLive } from "../../hooks/useLive";
import { shortDate } from "../../model/injury";
import { describeWeightChange, formatWeight, weightChangeOunces, weighInSummary, weighInsIn, weightWindowStart } from "../../model/weight";
import { useWellbeingPorts } from "../../WellbeingProvider";
import { WeightChart } from "./components/WeightChart";
import { WeightLogForm } from "./components/WeightLogForm";

export type WeightViewProps = {
  /** The athlete. Defaults to the signed-in user. */
  athleteId?: string;
  /** How many weeks the chart reaches back, this week included. Defaults to twelve. */
  weeks?: number;
};

const DEFAULT_WEEKS = 12;

// The weight check-in (FR-029): an optional weigh-in on a day, charted over the last weeks. It is a supplementary part of the diary.
// Entered and shown in pounds and ounces. A day with no weigh-in is a gap, not a zero.
export function WeightView({ athleteId: athleteIdProp, weeks = DEFAULT_WEEKS }: WeightViewProps) {
  const ports = useWellbeingPorts();
  const session = useSession();
  const athleteId = athleteIdProp ?? session.uid;
  const [today] = useState<DateKey>(() => dateKeyOf(new Date()));
  const from = weightWindowStart(today, weeks);
  const weights = useLive<Map<DateKey, number>>(
    (onData, onError) => ports.weight.subscribe(athleteId, from, today, onData, onError),
    `weight|${athleteId}|${from}|${today}`,
  );

  const readings = weights.data ?? new Map<DateKey, number>();
  const weighIns = weighInsIn(readings);
  const summary = weighInSummary(weighIns);

  return (
    <Stack gap="lg" component="section" aria-labelledby="weight-heading">
      <Stack gap={4}>
        <Title order={2} size="h3" id="weight-heading">
          Weight
        </Title>
        <Text c="dimmed" size="sm">
          An optional weigh-in on a day. Kept apart from your training and your diary entries.
        </Text>
      </Stack>

      {weights.loading ? (
        <LoadingState label="Loading your weight" />
      ) : weights.error ? (
        <ErrorState message="Your weight could not be loaded. Check your connection and try again." onRetry={weights.retry} />
      ) : (
        <>
          <WeightLogForm weights={readings} from={from} today={today} onSave={(date, kg) => ports.weight.save(date, kg)} />

          <Stack gap="xs">
            <Text fw={600} size="sm">
              {`Last ${weeks} weeks`}
            </Text>
            {summary === null ? (
              <Text size="sm" c="dimmed">
                {`No weigh-ins in the last ${weeks} weeks yet.`}
              </Text>
            ) : (
              <>
                <Text size="sm">
                  {`Latest ${formatWeight(summary.latest.kg)} on ${shortDate(summary.latest.date)}.`}
                  {weighIns.length > 1 ? ` ${describeWeightChange(weightChangeOunces(summary))} since ${shortDate(summary.first.date)}.` : ""}
                </Text>
                <WeightChart weighIns={weighIns} from={from} to={today} />
              </>
            )}
          </Stack>
        </>
      )}
    </Stack>
  );
}
