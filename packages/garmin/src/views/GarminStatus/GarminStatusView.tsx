"use client";

import { useEffect, useState } from "react";
import { Paper, Stack, Text, Title } from "@mantine/core";
import { ErrorState, LoadingState, StatusBadge } from "@milesstill/core";
import { useGarminPorts } from "../../GarminProvider";
import type { GarminStatus } from "../../model/records";
import { formatWhen, reasonOf, stateOf } from "../../model/connection";

type Props = {
  /** The athlete whose status is shown (a coach's athlete, or the signed-in athlete). */
  athleteId: string;
};

const BADGE = {
  connected: { status: "success", text: "Connected" },
  "needs-reconnect": { status: "warning", text: "Reconnect needed" },
  disconnected: { status: "neutral", text: "Not connected" },
} as const;

// V-27. A read-only card for a coach (FR-018, FR-019). It shows the connection state, the last import and the last
// failure. It has no key, no form and no controls. The athlete manages the connection.
export function GarminStatusView({ athleteId }: Props) {
  const { status: statusPort } = useGarminPorts();
  const [status, setStatus] = useState<GarminStatus | null | undefined>(undefined);
  const [loadFailed, setLoadFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    setLoadFailed(false);
    return statusPort.subscribeStatus(
      athleteId,
      (next) => setStatus(next),
      () => setLoadFailed(true),
    );
  }, [statusPort, athleteId, attempt]);

  if (loadFailed) {
    return (
      <ErrorState
        title="Could not load Garmin status"
        message="Check your connection, then try again."
        onRetry={() => setAttempt((n) => n + 1)}
      />
    );
  }
  if (status === undefined) return <LoadingState label="Loading Garmin status" />;

  return <GarminStatusCard status={status} />;
}

/** The card itself, with no data access. Used by the view and by stories. */
export function GarminStatusCard({ status }: { status: GarminStatus | null }) {
  const state = stateOf(status);
  const badge = BADGE[state];
  return (
    <Paper withBorder p="md" radius="md" component="section" aria-labelledby="garmin-status-card" maw={420}>
      <Stack gap="xs">
        <Title order={2} size="h4" id="garmin-status-card">
          Garmin
        </Title>
        <div>
          <StatusBadge status={badge.status}>{badge.text}</StatusBadge>
        </div>
        <Text size="sm">
          <Text component="span" fw={600}>
            Last import:
          </Text>{" "}
          {status?.lastImportAt !== undefined ? formatWhen(status.lastImportAt) : "None yet"}
        </Text>
        <Text size="sm">
          <Text component="span" fw={600}>
            Last failure:
          </Text>{" "}
          {status?.lastFailureAt !== undefined
            ? `${formatWhen(status.lastFailureAt)}${reasonOf(status) ? `. ${reasonOf(status)}` : ""}`
            : "None"}
        </Text>
      </Stack>
    </Paper>
  );
}
