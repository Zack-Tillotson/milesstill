"use client";

import { Box, Text } from "@mantine/core";
import { Num, formatDistance, formatDuration, type DistanceUnit } from "@milesstill/core";
import type { HeartRateZone } from "../../model/records";
import { formatPace } from "../../model/pace";
import { zoneLabel } from "../../model/labels";

type Props = {
  distanceMetres: number;
  durationSeconds: number;
  zone?: HeartRateZone;
  /** The unit for the distance and the pace. */
  unit: DistanceUnit;
};

// The four figures of a run, as a definition list: distance, time, pace and zone. Numbers use Num, so they line up.
export function RunFigures({ distanceMetres, durationSeconds, zone, unit }: Props) {
  const pace = formatPace(distanceMetres, durationSeconds, unit);
  const items: { term: string; value: string }[] = [
    { term: "Distance", value: formatDistance(distanceMetres, unit) },
    { term: "Time", value: formatDuration(durationSeconds) },
    { term: "Pace", value: pace ?? "Not worked out" },
  ];
  if (zone) items.push({ term: "Zone", value: zoneLabel(zone) });

  return (
    <Box component="dl" style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(96px, 1fr))", gap: "var(--mantine-spacing-sm)", margin: 0 }}>
      {items.map((item) => (
        <Box key={item.term}>
          <Text component="dt" size="xs" c="dimmed" fw={600}>
            {item.term}
          </Text>
          <Text component="dd" m={0} fw={700}>
            <Num>{item.value}</Num>
          </Text>
        </Box>
      ))}
    </Box>
  );
}
