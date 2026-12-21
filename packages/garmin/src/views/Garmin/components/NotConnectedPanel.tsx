"use client";

import { Stack, Text, Title } from "@mantine/core";
import { ConnectForm } from "./ConnectForm";
import { ConnectSteps } from "./ConnectSteps";

type Props = {
  busy: boolean;
  onConnect: (apiKey: string) => void;
};

// Not connected: what Garmin access is for, how to get a key, and the form.
export function NotConnectedPanel({ busy, onConnect }: Props) {
  return (
    <Stack gap="lg">
      <Stack gap="xs">
        <Title order={2} size="h3">
          Connect Garmin
        </Title>
        <Text>
          Miles Still reads your completed runs from Garmin Connect once an hour, so they appear on your calendar without typing them in.
        </Text>
        <Text>
          The connection only reads. It never changes anything in Garmin. You can always log a run by hand, whether or not Garmin is
          connected.
        </Text>
      </Stack>
      <ConnectSteps />
      <ConnectForm busy={busy} onConnect={onConnect} />
    </Stack>
  );
}
