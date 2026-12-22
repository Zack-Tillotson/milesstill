"use client";

import type { ReactNode } from "react";
import { Box, Text } from "@mantine/core";

type Props = {
  /** The screen's name, shown in the title bar, for example "Training". */
  title: string;
  /** A short label in the title bar's corner, for example "Sample plan". */
  badge?: string;
  /** A line under the screen, saying what it shows. */
  caption?: string;
  /**
   * A picture of the app, not a control. It is hidden from screen readers and cannot take focus, and the copy beside it
   * says what it shows. Real content stays out of the accessibility tree, so the page reads once.
   */
  decorative?: boolean;
  children: ReactNode;
};

// A screen of the app, framed like a window: a title bar, then the screen itself. The content is rendered from the same
// components the app uses, with sample data, so it stays true to the product (D-112, D-114). No images, no shadows.
export function ProductFrame({ title, badge, caption, decorative = false, children }: Props) {
  return (
    <Box
      component="figure"
      m={0}
      style={{
        // The frame can sit on an ink band: it sets its own text color, so the screen reads the same anywhere.
        color: "var(--mantine-color-text)",
        overflow: "hidden",
        border: "1px solid var(--milesstill-rule)",
        borderRadius: "var(--mantine-radius-md)",
        background: "var(--mantine-color-body)",
      }}
    >
      <Box
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 12,
          padding: "12px 16px",
          borderBottom: "1px solid var(--milesstill-rule)",
        }}
      >
        <Text fw={700} size="sm">
          {title}
        </Text>
        {badge ? (
          <Text size="xs" c="dimmed" fw={600} tt="uppercase" style={{ letterSpacing: "0.06em" }}>
            {badge}
          </Text>
        ) : null}
      </Box>
      <Box
        p="md"
        style={{ display: "grid", gap: "var(--mantine-spacing-md)" }}
        aria-hidden={decorative ? true : undefined}
        inert={decorative ? true : undefined}
      >
        {children}
      </Box>
      {caption ? (
        <Text component="figcaption" size="sm" c="dimmed" px="md" pb="md" m={0}>
          {caption}
        </Text>
      ) : null}
    </Box>
  );
}
