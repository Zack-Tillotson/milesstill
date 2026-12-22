"use client";

import type { ReactNode } from "react";
import { Box, Stack, Text, Title } from "@mantine/core";

type Props = {
  icon?: ReactNode;
  title: string;
  description?: ReactNode;
  /** One call to action, such as a button. */
  action?: ReactNode;
};

// What a list or page shows when there is nothing in it yet. Centered, with one way forward.
export function EmptyState({ icon, title, description, action }: Props) {
  return (
    <Stack align="center" ta="center" gap="sm" py="xl" maw={400} mx="auto">
      {icon ? <Box c="dimmed">{icon}</Box> : null}
      <Title order={2} size="h3">
        {title}
      </Title>
      {description ? (
        <Text component="div" c="dimmed">
          {description}
        </Text>
      ) : null}
      {action ? <Box mt="xs">{action}</Box> : null}
    </Stack>
  );
}
