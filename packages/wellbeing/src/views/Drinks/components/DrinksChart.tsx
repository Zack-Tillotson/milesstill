"use client";

import { Box, Text } from "@mantine/core";
import type { DrinkWeek } from "../../../model/drinks";
import { shortDate } from "../../../model/injury";

type Props = { weeks: DrinkWeek[] };

// Drinks by week, as bars, oldest first. Plain CSS, no chart library. The figure is written under each bar, and the whole
// chart is also described in its label, so the numbers are never only in the picture.
export function DrinksChart({ weeks }: Props) {
  const peak = Math.max(1, ...weeks.map((week) => week.total));
  const summary = weeks
    .map((week) =>
      week.daysLogged === 0
        ? `${shortDate(week.from)} to ${shortDate(week.to)}: not logged`
        : `${shortDate(week.from)} to ${shortDate(week.to)}: ${week.total} ${week.total === 1 ? "drink" : "drinks"} over ${week.daysLogged} logged ${week.daysLogged === 1 ? "day" : "days"}`,
    )
    .join("; ");

  return (
    <Box>
      <Box
        role="img"
        aria-label={`Bar chart of drinks by week, from the oldest week to the latest. ${summary}.`}
        style={{ display: "grid", gridTemplateColumns: `repeat(${weeks.length}, minmax(0, 1fr))`, gap: 4, alignItems: "end", height: 140, borderBottom: "1px solid var(--mantine-color-default-border)" }}
      >
        {weeks.map((week) => (
          <Box key={week.to} aria-hidden="true" style={{ height: "100%", minWidth: 0, display: "flex", alignItems: "flex-end" }}>
            <Box
              style={{
                width: "100%",
                height: week.total > 0 ? `${Math.max(4, Math.round((week.total / peak) * 100))}%` : 0,
                background: "var(--mantine-color-interactive-filled)",
                borderRadius: "2px 2px 0 0",
              }}
            />
          </Box>
        ))}
      </Box>
      <Box aria-hidden="true" style={{ display: "grid", gridTemplateColumns: `repeat(${weeks.length}, minmax(0, 1fr))`, gap: 4, marginTop: 4 }}>
        {weeks.map((week) => (
          <Box key={week.to} ta="center" style={{ minWidth: 0 }}>
            <Text size="xs" fw={600} style={{ lineHeight: 1.2 }}>
              {week.daysLogged > 0 ? week.total : "–"}
            </Text>
            <Text size="xs" c="dimmed" style={{ lineHeight: 1.2 }}>
              {week.to.slice(8)}
            </Text>
          </Box>
        ))}
      </Box>
    </Box>
  );
}
