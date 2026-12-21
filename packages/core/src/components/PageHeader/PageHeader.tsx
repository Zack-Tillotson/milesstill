"use client";

import type { ReactNode } from "react";
import { Box, Group, Stack, Text, Title } from "@mantine/core";

type Props = {
  title: string;
  /** A sentence under the title. */
  description?: ReactNode;
  /** A link back, rendered above the title. The caller passes the link, because core has no router. */
  back?: ReactNode;
  /** Buttons or links for the page. They sit right of the title on wide screens and wrap under it on phones. */
  actions?: ReactNode;
};

export function PageHeader({ title, description, back, actions }: Props) {
  return (
    <Stack gap="xs" pb="md">
      {back ? <Box>{back}</Box> : null}
      <Group justify="space-between" align="flex-start" gap="md" wrap="wrap">
        <Stack gap={6} style={{ flex: "1 1 280px", minWidth: 0 }}>
          <Title order={1}>{title}</Title>
          {description ? (
            <Text component="div" c="dimmed" maw={720}>
              {description}
            </Text>
          ) : null}
        </Stack>
        {actions ? (
          <Group gap="sm" style={{ flex: "0 1 auto" }}>
            {actions}
          </Group>
        ) : null}
      </Group>
    </Stack>
  );
}
