"use client";

import { Box, Group, Text } from "@mantine/core";
import { formatDistance } from "@milesstill/core";
import type { WeekVolume } from "../../../model/volume";
import { formatDayMonth } from "../../../model/week";
import { useUnits } from "@milesstill/identity";

type Props = { weeks: WeekVolume[] };

// Planned and actual distance by week, as bars. Plain CSS, no chart library. Each bar is also in the table
// beside the chart, so the figures are never only in the picture. Planned is an outline and actual is solid,
// so the two differ in shape as well as colour.
export function VolumeChart({ weeks }: Props) {
  const { units } = useUnits();
  const peak = Math.max(1, ...weeks.flatMap((week) => [week.plannedMetres, week.actualMetres]));
  const first = weeks[0];
  const last = weeks[weeks.length - 1];
  const summary = weeks
    .map((week) => `${formatDayMonth(week.weekStart)}: planned ${formatDistance(week.plannedMetres, units)}, actual ${formatDistance(week.actualMetres, units)}`)
    .join("; ");

  return (
    <Box>
      <Group gap="md" mb="xs">
        <Group gap={6}>
          <Box aria-hidden="true" w={12} h={12} style={{ border: "2px solid var(--mantine-color-dimmed)", borderRadius: 2 }} />
          <Text size="sm">Planned</Text>
        </Group>
        <Group gap={6}>
          <Box aria-hidden="true" w={12} h={12} style={{ background: "var(--mantine-color-interactive-filled)", borderRadius: 2 }} />
          <Text size="sm">Actual</Text>
        </Group>
      </Group>
      <Box
        role="img"
        aria-label={`Bar chart of planned and actual distance for the last ${weeks.length} weeks, from the week of ${formatDayMonth(first.weekStart)} to ${formatDayMonth(last.weekStart)}. ${summary}.`}
        style={{ display: "grid", gridTemplateColumns: `repeat(${weeks.length}, minmax(0, 1fr))`, gap: 4, alignItems: "end", height: 160, borderBottom: "1px solid var(--mantine-color-default-border)" }}
      >
        {weeks.map((week) => (
          <Box key={week.weekStart} aria-hidden="true" style={{ display: "flex", gap: 2, alignItems: "flex-end", height: "100%", minWidth: 0 }}>
            <Bar metres={week.plannedMetres} peak={peak} planned />
            <Bar metres={week.actualMetres} peak={peak} />
          </Box>
        ))}
      </Box>
      <Box aria-hidden="true" style={{ display: "grid", gridTemplateColumns: `repeat(${weeks.length}, minmax(0, 1fr))`, gap: 4, marginTop: 4 }}>
        {weeks.map((week) => (
          <Text key={week.weekStart} component="span" size="xs" c="dimmed" ta="center" style={{ lineHeight: 1.2 }}>
            {week.weekStart.slice(8)}
          </Text>
        ))}
      </Box>
    </Box>
  );
}

function Bar({ metres, peak, planned }: { metres: number; peak: number; planned?: boolean }) {
  const height = metres > 0 ? Math.max(2, Math.round((metres / peak) * 100)) : 0;
  return (
    <Box
      style={{
        flex: 1,
        minWidth: 0,
        height: `${height}%`,
        background: planned ? "transparent" : "var(--mantine-color-interactive-filled)",
        border: planned ? "2px solid var(--mantine-color-dimmed)" : undefined,
        borderRadius: "2px 2px 0 0",
        boxSizing: "border-box",
      }}
    />
  );
}
