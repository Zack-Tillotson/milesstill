"use client";

import type { ReactNode } from "react";
import { Box, Text, useComputedColorScheme } from "@mantine/core";
import { brand } from "../../tokens";

type Props = {
  children: ReactNode;
  /** Shown above the note, for example "Week 3". */
  context?: string;
};

// A note on the training, set apart from the runner's own log. A pale lilac panel with an ink rule (D-038).
export function TrainingNote({ children, context }: Props) {
  const scheme = useComputedColorScheme("light");
  const dark = scheme === "dark";
  return (
    <Box
      component="aside"
      aria-label="Note"
      style={{
        background: dark ? brand.noteDark : brand.note,
        borderLeft: `4px solid ${dark ? brand.lilac : brand.ink}`,
        borderRadius: "0 var(--mantine-radius-md) var(--mantine-radius-md) 0",
        padding: "var(--mantine-spacing-md)",
      }}
    >
      <Text size="xs" fw={600} tt="uppercase" c="dimmed" style={{ letterSpacing: "0.06em" }}>
        Note{context ? ` · ${context}` : ""}
      </Text>
      <Text mt={6}>{children}</Text>
    </Box>
  );
}
