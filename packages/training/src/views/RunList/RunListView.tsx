"use client";

import { Badge, Group, Stack, Text, UnstyledButton } from "@mantine/core";
import { EmptyState, ErrorState, LoadingState, Num, formatDistance, formatDuration, icons } from "@milesstill/core";
import type { DateKey } from "@milesstill/shared";
import { LogSourceBadge } from "../../components/LogSourceBadge/LogSourceBadge";
import { useLiveValue } from "../../hooks/useData";
import { zoneLabel } from "../../model/labels";
import type { RunLog } from "../../model/records";
import { isEdited } from "../../model/runLog";
import { formatLongDate } from "../../model/week";
import { useTrainingPorts } from "../../TrainingProvider";
import { useUnits } from "@milesstill/identity";

export type RunListViewProps = {
  /** Whose runs. A coach passes an athlete's id to see their logs (FR-018). */
  athleteId: string;
  /** The first and last day, both inclusive. */
  from: DateKey;
  to: DateKey;
  /** When given, each run is a button, so a page can open the run. */
  onSelect?: (log: RunLog) => void;
};

// Logs in a date range, newest first, read only (FR-018). Each row says where the run came from, whether it
// matched a planned run, and its distance, time and zone.
export function RunListView({ athleteId, from, to, onSelect }: RunListViewProps) {
  const { units } = useUnits();
  const ports = useTrainingPorts();
  const logs = useLiveValue<RunLog[]>(
    (onData, onError) => ports.logs.subscribeLogs(athleteId, from, to, onData, onError),
    `logs|${athleteId}|${from}|${to}`,
  );

  if (logs.loading) return <LoadingState label="Loading runs" />;
  if (logs.error) return <ErrorState message="The runs could not be loaded. Check your connection and try again." onRetry={logs.retry} />;

  const runs = [...(logs.data ?? [])].sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id));
  if (runs.length === 0) {
    return (
      <EmptyState
        icon={<icons.run size={40} weight="duotone" />}
        title="No runs in this period"
        description="Logged and imported runs in these dates show here."
      />
    );
  }

  return (
    <Stack component="ul" gap="sm" style={{ listStyle: "none", padding: 0, margin: 0 }} aria-label="Runs">
      {runs.map((log) => {
        const matched = Boolean(log.plannedWorkoutId);
        const content = (
          <Stack gap={6}>
            <Group gap="sm" justify="space-between" wrap="wrap">
              <Text fw={700}>{formatLongDate(log.date)}</Text>
              <LogSourceBadge source={log.source} edited={isEdited(log)} />
            </Group>
            <Group gap="lg" wrap="wrap">
              <Num fw={600}>{formatDistance(log.distanceMetres, units)}</Num>
              <Num>{formatDuration(log.durationSeconds)}</Num>
              {log.zone ? <Num>{zoneLabel(log.zone)}</Num> : <Text size="sm" c="dimmed">No zone</Text>}
            </Group>
            <Badge variant="outline" color="gray" w="fit-content" leftSection={matched ? <icons.done aria-hidden="true" size={12} /> : undefined}>
              {matched ? "Matched to a planned run" : "Unplanned"}
            </Badge>
          </Stack>
        );
        return (
          <li key={`${log.date}-${log.id}`} style={{ border: "1px solid var(--mantine-color-default-border)", borderRadius: "var(--mantine-radius-md)", padding: "var(--mantine-spacing-md)" }}>
            {onSelect ? (
              <UnstyledButton onClick={() => onSelect(log)} style={{ width: "100%", display: "block", textAlign: "left", color: "inherit" }}>
                {content}
              </UnstyledButton>
            ) : (
              content
            )}
          </li>
        );
      })}
    </Stack>
  );
}
