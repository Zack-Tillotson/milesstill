"use client";

import { Box, Text } from "@mantine/core";
import { Num, formatDuration } from "@milesstill/core";
import { zoneLabel } from "../../model/labels";
import type { StrengthSession } from "../../model/records";

type Props = {
  session: Pick<StrengthSession, "durationSeconds" | "zone" | "totalSets" | "totalReps" | "averageHeartRate" | "maxHeartRate" | "calories">;
};

// The figures of a strength session, as a definition list: time first, then whichever of zone, sets, reps, heart rate and
// calories the session has (D-123). There is no distance and no pace, so none is shown. Numbers use Num, so they line up.
export function StrengthSessionFigures({ session }: Props) {
  const items: { term: string; value: string }[] = [{ term: "Time", value: formatDuration(session.durationSeconds) }];
  if (session.zone) items.push({ term: "Zone", value: zoneLabel(session.zone) });
  if (session.totalSets !== undefined) items.push({ term: "Sets", value: String(session.totalSets) });
  if (session.totalReps !== undefined) items.push({ term: "Reps", value: String(session.totalReps) });
  if (session.averageHeartRate !== undefined) {
    items.push({ term: "Heart rate", value: session.maxHeartRate !== undefined ? `${session.averageHeartRate} avg, ${session.maxHeartRate} max` : `${session.averageHeartRate} avg` });
  }
  if (session.calories !== undefined) items.push({ term: "Calories", value: String(session.calories) });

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
