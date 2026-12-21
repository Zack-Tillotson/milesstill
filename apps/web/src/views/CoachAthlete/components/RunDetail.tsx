"use client";

import type { ReactNode } from "react";
import { Button, Group, Paper, Stack, Text, Title } from "@mantine/core";
import { Num, formatDistance, formatDuration } from "@milestill/core";
import { CommentThreadView } from "@milestill/messaging";
import { LOG_SOURCE_LABELS, formatLongDate, formatPace, zoneLabel, type RunLog } from "@milestill/training";

type Props = {
  athleteId: string;
  log: RunLog;
  viewerName: string;
  onClose: () => void;
};

// One run as the coach sees it, with its comment thread (C-01). Read only, apart from comments.
export function RunDetail({ athleteId, log, viewerName, onClose }: Props) {
  const pace = formatPace(log.distanceMetres, log.durationSeconds);
  return (
    <Stack gap="md">
      <Paper withBorder p="lg" radius="md">
        <Stack gap="md">
          <Group justify="space-between" align="flex-start" wrap="nowrap">
            <div>
              <Title order={3} size="h4">{formatLongDate(log.date)}</Title>
              <Text size="sm" c="dimmed">{LOG_SOURCE_LABELS[log.source]}{log.plannedWorkoutId ? ", matched to a planned run" : ", not planned"}</Text>
            </div>
            <Button variant="default" size="xs" onClick={onClose}>Close run</Button>
          </Group>
          <Group gap="xl" wrap="wrap">
            <Stat label="Distance"><Num>{formatDistance(log.distanceMetres, "km")}</Num></Stat>
            <Stat label="Time"><Num>{formatDuration(log.durationSeconds)}</Num></Stat>
            <Stat label="Pace"><Num>{pace ? `${pace} per km` : "No pace"}</Num></Stat>
            <Stat label="Heart-rate zone">{log.zone ? zoneLabel(log.zone) : "Not recorded"}</Stat>
            <Stat label="Feeling">{log.feeling ? `${log.feeling} of 10` : "Not recorded"}</Stat>
          </Group>
          {log.comment ? (
            <Text>
              <Text component="span" fw={600}>The athlete wrote: </Text>
              {log.comment}
            </Text>
          ) : null}
        </Stack>
      </Paper>

      <Stack gap="xs">
        <Title order={3} size="h4">Comments on this run</Title>
        <CommentThreadView athleteId={athleteId} logId={log.id} viewerName={viewerName} />
      </Stack>
    </Stack>
  );
}

function Stat({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div>
      <Text size="xs" c="dimmed" tt="uppercase" fw={700}>{label}</Text>
      <Text fw={600}>{children}</Text>
    </div>
  );
}
