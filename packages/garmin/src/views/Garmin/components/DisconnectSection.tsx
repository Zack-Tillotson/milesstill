"use client";

import { Stack, Text, Title } from "@mantine/core";
import { ConfirmButton } from "@milesstill/core";

type Props = {
  busy: boolean;
  onDisconnect: () => void;
};

// Two presses, because it stops imports and deletes the stored key (FR-014). The athlete is told to delete the key in Garmin Connect too.
export function DisconnectSection({ busy, onDisconnect }: Props) {
  return (
    <Stack gap="xs" component="section" aria-labelledby="garmin-disconnect">
      <Title order={2} size="h4" id="garmin-disconnect">
        Disconnect
      </Title>
      <Text c="dimmed" size="sm">
        Disconnecting deletes Miles Still&apos;s copy of your key and stops imports. Then delete the key in Garmin Connect too, so
        that it can no longer be used.
      </Text>
      <ConfirmButton
        label="Disconnect Garmin"
        confirmLabel="Yes, disconnect"
        onConfirm={onDisconnect}
        disabled={busy}
        variant="light"
      />
    </Stack>
  );
}
