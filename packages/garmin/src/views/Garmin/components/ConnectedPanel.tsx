"use client";

import { Alert, Stack, Text } from "@mantine/core";
import type { GarminStatus } from "../../../model/records";
import { formatDay, formatWhen, keyExpiry } from "../../../model/connection";
import { DisconnectSection } from "./DisconnectSection";

type Props = {
  status: GarminStatus;
  now: number;
  busy: boolean;
  onDisconnect: () => void;
};

// Connected: what was last imported, when the key expires, and how to disconnect. There is no import button:
// imports are scheduled hourly (ADR-009).
export function ConnectedPanel({ status, now, busy, onDisconnect }: Props) {
  const expiry = keyExpiry(status, now);
  return (
    <Stack gap="md">
      <Text>
        {status.lastImportAt !== undefined
          ? `Last successful import: ${formatWhen(status.lastImportAt)}.`
          : "No import has finished yet. The first one runs within the hour."}
      </Text>
      <Text>Runs are imported automatically, about once an hour.</Text>

      {status.keyExpiresAt !== undefined ? <Text>Your key expires on {formatDay(status.keyExpiresAt)}.</Text> : null}
      {expiry === "expiring" ? (
        <Alert color="warning" variant="light" title="Your key expires soon">
          Create a new key in Garmin Connect, then connect again before this one expires. Imports stop when it does.
        </Alert>
      ) : null}
      {expiry === "expired" ? (
        <Alert color="error" variant="light" title="Your key has expired">
          Create a new key in Garmin Connect, then connect again.
        </Alert>
      ) : null}

      <DisconnectSection busy={busy} onDisconnect={onDisconnect} />
    </Stack>
  );
}
