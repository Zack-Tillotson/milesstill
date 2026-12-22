"use client";

import { Alert, Stack } from "@mantine/core";
import { StatusBadge } from "@milesstill/core";
import type { GarminStatus } from "../../../model/records";
import { stateOf } from "../../../model/connection";
import { ConnectedPanel } from "./ConnectedPanel";
import { FailuresPanel } from "./FailuresPanel";
import { NotConnectedPanel } from "./NotConnectedPanel";
import { ReconnectPanel } from "./ReconnectPanel";

export type GarminAction = "connect" | "disconnect";

type Props = {
  /** Null when there is no status record: the athlete has not connected. */
  status: GarminStatus | null;
  /** Epoch milliseconds, for the key expiry notes. */
  now: number;
  /** The action that is running, if any. Its controls are disabled. */
  pending: GarminAction | null;
  /** The action that failed last, if any. Shown as a message above the panel. */
  failed: GarminAction | null;
  onConnect: (apiKey: string) => void;
  onDisconnect: () => void;
};

const FAILED_MESSAGE: Record<GarminAction, { title: string; text: string }> = {
  connect: {
    title: "Miles Still could not connect Garmin",
    text: "Check that you copied the key in full and that it has not expired, then try again.",
  },
  disconnect: {
    title: "Miles Still could not disconnect Garmin",
    text: "Nothing has changed. Try again.",
  },
};

const BADGE = {
  connected: { status: "success", text: "Connected" },
  "needs-reconnect": { status: "warning", text: "Reconnect needed" },
  disconnected: { status: "neutral", text: "Not connected" },
} as const;

// Everything the athlete sees on /app/garmin/ once the status is known. Pure: the container supplies the state.
export function GarminBody({ status, now, pending, failed, onConnect, onDisconnect }: Props) {
  const state = stateOf(status);
  const badge = BADGE[state];
  const busy = pending !== null;

  return (
    <Stack gap="xl" maw={640}>
      <div>
        <StatusBadge status={badge.status}>{badge.text}</StatusBadge>
      </div>

      {failed ? (
        <Alert role="alert" color="error" variant="light" title={FAILED_MESSAGE[failed].title}>
          {FAILED_MESSAGE[failed].text}
        </Alert>
      ) : null}

      {state === "connected" && status ? (
        <ConnectedPanel status={status} now={now} busy={busy} onDisconnect={onDisconnect} />
      ) : state === "needs-reconnect" && status ? (
        <ReconnectPanel status={status} busy={busy} onConnect={onConnect} onDisconnect={onDisconnect} />
      ) : (
        <NotConnectedPanel busy={busy} onConnect={onConnect} />
      )}

      <FailuresPanel status={status} />
    </Stack>
  );
}
