"use client";

import { Alert, Stack, Text, Title } from "@mantine/core";
import type { GarminStatus } from "../../../model/records";
import { formatWhen, reasonOf } from "../../../model/connection";
import { ConnectForm } from "./ConnectForm";
import { ConnectSteps } from "./ConnectSteps";
import { DisconnectSection } from "./DisconnectSection";

type Props = {
  status: GarminStatus;
  busy: boolean;
  onConnect: (apiKey: string) => void;
  onDisconnect: () => void;
};

// Garmin refused the key, so imports have stopped (FR-019). The reason is shown, and the form comes back.
export function ReconnectPanel({ status, busy, onConnect, onDisconnect }: Props) {
  return (
    <Stack gap="lg">
      <Alert role="alert" color="warning" variant="light" title="Garmin needs you to reconnect">
        <Stack gap={4}>
          <Text>
            Garmin rejected your key, so imports have stopped. This usually means the key expired, or it was deleted in Garmin Connect.
          </Text>
          {reasonOf(status) ? (
            <Text size="sm">
              Reason: {reasonOf(status)}
              {status.lastFailureAt !== undefined ? ` (${formatWhen(status.lastFailureAt)})` : ""}
            </Text>
          ) : null}
        </Stack>
      </Alert>
      <Stack gap="xs">
        <Title order={2} size="h3">
          Reconnect Garmin
        </Title>
        <Text>Create a new key in Garmin Connect, then paste it here.</Text>
      </Stack>
      <ConnectSteps />
      <ConnectForm busy={busy} onConnect={onConnect} submitLabel="Reconnect Garmin" />
      <DisconnectSection busy={busy} onDisconnect={onDisconnect} />
    </Stack>
  );
}
