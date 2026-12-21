"use client";

import { Group, Loader, Text } from "@mantine/core";

type Props = {
  /** Visible text, and what a screen reader announces. */
  label?: string;
};

export function LoadingState({ label = "Loading" }: Props) {
  return (
    <Group role="status" justify="center" gap="sm" py="xl">
      <Loader size="sm" />
      <Text>{label}</Text>
    </Group>
  );
}
