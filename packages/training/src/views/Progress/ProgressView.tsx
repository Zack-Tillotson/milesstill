"use client";

import { useState } from "react";
import { Button, SimpleGrid, Stack, Text, VisuallyHidden } from "@mantine/core";
import { EmptyState, ErrorState, LoadingState, Num, PageHeader, formatDistance, icons } from "@milesstill/core";
import { useSession, useUnits } from "@milesstill/identity";
import { dateKeyOf, type DateKey } from "@milesstill/shared";
import { useLiveValue } from "../../hooks/useData";
import type { PlannedWorkout, RunLog } from "../../model/records";
import { progressSummary, weeklyVolume, type WeekVolume } from "../../model/volume";
import { recentWeekStarts, weekRange } from "../../model/week";
import { useTrainingPorts } from "../../TrainingProvider";
import { VolumeChart } from "./components/VolumeChart";
import { VolumeTable } from "./components/VolumeTable";

export type ProgressViewProps = {
  /** The athlete. Defaults to the signed-in user. */
  athleteId?: string;
  /** Shown inside another page's section: no page header, and the chart's heading is one level down. */
  embedded?: boolean;
};

const WEEKS = 12;

// Progress over the last twelve weeks (FR-010): this week's figures, runs done against planned, adherence, the
// longest run, and planned against actual distance by week, with the table beside the chart.
export function ProgressView({ athleteId: athleteIdProp, embedded = false }: ProgressViewProps) {
  const { units } = useUnits();
  const ports = useTrainingPorts();
  const session = useSession();
  const athleteId = athleteIdProp ?? session.uid;
  const [today] = useState<DateKey>(() => dateKeyOf(new Date()));
  const weekStarts = recentWeekStarts(today, WEEKS);
  const range = { from: weekStarts[0], to: weekRange(weekStarts[WEEKS - 1]).to };
  const [showTable, setShowTable] = useState(false);

  const workouts = useLiveValue<PlannedWorkout[]>(
    (onData, onError) => ports.plans.subscribeWorkouts(athleteId, range.from, range.to, onData, onError),
    `workouts|${athleteId}|${range.from}`,
  );
  const logs = useLiveValue<RunLog[]>(
    (onData, onError) => ports.logs.subscribeLogs(athleteId, range.from, range.to, onData, onError),
    `logs|${athleteId}|${range.from}`,
  );

  if (workouts.loading || logs.loading) return <LoadingState label="Loading your progress" />;
  if (workouts.error || logs.error) {
    return (
      <Stack gap="md">
        {embedded ? null : <PageHeader title="Progress" description="Planned and actual distance over the last 12 weeks." />}
        <ErrorState
          message="Your progress could not be loaded. Check your connection and try again."
          onRetry={() => {
            workouts.retry();
            logs.retry();
          }}
        />
      </Stack>
    );
  }

  const planned = workouts.data ?? [];
  const actual = logs.data ?? [];
  const header = embedded ? null : <PageHeader title="Progress" description="Planned and actual distance over the last 12 weeks." />;

  if (planned.length === 0 && actual.length === 0) {
    return (
      <Stack gap="md">
        {header}
        <EmptyState
          icon={<icons.progress size={40} weight="duotone" />}
          title="No runs yet"
          description="Once you log a run, or your plan has runs in it, your progress shows here."
        />
      </Stack>
    );
  }

  const summary = progressSummary(planned, actual, today);
  const weeks = weeklyVolume(weekStarts, planned, actual);
  const adherence = summary.adherencePercent === null ? "No runs due yet" : `${summary.adherencePercent}%`;

  return (
    <Stack gap="xl">
      {header}

      <SimpleGrid cols={{ base: 2, sm: 4 }} spacing="md" aria-label="Summary">
        <Figure label="This week" value={formatDistance(summary.thisWeekMetres, units)} />
        <Figure label="Runs done" value={`${summary.thisWeekCompletedRuns} of ${summary.thisWeekPlannedRuns}`} />
        <Figure label="Adherence" value={adherence} />
        <Figure label="Longest run" value={formatDistance(summary.longestRunMetres, units)} />
      </SimpleGrid>

      <Stack gap="sm">
        <Text component={embedded ? "h3" : "h2"} fw={700} size="lg" m={0}>
          Planned and actual by week
        </Text>
        <VolumeChart weeks={weeks} />
        <Button variant="subtle" size="sm" w="fit-content" aria-expanded={showTable} onClick={() => setShowTable((shown) => !shown)}>
          {showTable ? "Hide the table" : "Show the figures as a table"}
        </Button>
        {showTable ? <VolumeTable weeks={weeks} /> : <TableForScreenReaders weeks={weeks} />}
      </Stack>
    </Stack>
  );
}

function Figure({ label, value }: { label: string; value: string }) {
  return (
    <Stack gap={2}>
      <Text size="sm" c="dimmed">
        {label}
      </Text>
      <Text fw={700} size="xl" component="div">
        <Num>{value}</Num>
      </Text>
    </Stack>
  );
}

// The table is always in the page for screen readers, and visually hidden until it is shown.
function TableForScreenReaders({ weeks }: { weeks: WeekVolume[] }) {
  return (
    <VisuallyHidden>
      <VolumeTable weeks={weeks} />
    </VisuallyHidden>
  );
}
