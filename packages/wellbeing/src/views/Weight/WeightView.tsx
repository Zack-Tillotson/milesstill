"use client";

import { useState } from "react";
import { Stack, Text, Title } from "@mantine/core";
import { ErrorState, LoadingState } from "@milesstill/core";
import type { DistanceUnit } from "@milesstill/core/units";
import { useSession, useUnits } from "@milesstill/identity";
import { dateKeyOf, type DateKey } from "@milesstill/shared";
import { useLive } from "../../hooks/useLive";
import { shortDate } from "../../model/injury";
import { formatWeight, weightChange, weighInSummary, weighInsIn, weightUnitOf, weightWindowStart } from "../../model/weight";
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

// The weight check-in (FR-029): an optional weigh-in on a day, charted over the last weeks. It is a supplementary part of the
// diary. Shown in pounds with miles and kilograms with kilometres. A day with no weigh-in is a gap, not a zero.
export function WeightView({ athleteId: athleteIdProp, weeks = DEFAULT_WEEKS }: WeightViewProps) {
  const ports = useWellbeingPorts();
  const session = useSession();
  const { units } = useUnits();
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
          <WeightLogForm
            weights={readings}
            from={from}
            today={today}
            unit={units}
            onSave={(date, kg) => ports.weight.save(date, kg)}
          />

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
                  {`Latest ${formatWeight(summary.latest.kg, units)} on ${shortDate(summary.latest.date)}.`}
                  {weighIns.length > 1 ? ` ${describeChange(weightChange(summary, units), units)} since ${shortDate(summary.first.date)}.` : ""}
                </Text>
                <WeightChart weighIns={weighIns} from={from} to={today} unit={units} />
              </>
            )}
          </Stack>
        </>
      )}
    </Stack>
  );
}

function describeChange(change: number, unit: DistanceUnit): string {
  if (change === 0) return "No change";
  const amount = `${Math.abs(change).toFixed(1)} ${weightUnitOf(unit)}`;
  return change < 0 ? `Down ${amount}` : `Up ${amount}`;
}
