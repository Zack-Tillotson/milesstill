"use client";

import { useEffect, useRef } from "react";
import { Box, Button, Paper, Stack, Text } from "@mantine/core";
import { Num, formatDistance, type DistanceUnit } from "@milesstill/core";
import type { DateKey } from "@milesstill/shared";
import type { PlanWeekRow } from "../../model/planProgress";
import { formatDayMonth } from "../../model/week";

/** "3 of 4 runs done, 24.0 km of 30.0 km", or the planned version before a week has run. "Nothing planned" for a rest week. */
export function weekSummaryText(row: Pick<PlanWeekRow, "planned" | "completed" | "plannedMetres" | "actualMetres">, showActual: boolean, unit: DistanceUnit): string {
  if (row.planned === 0) return "Nothing planned";
  const runs = `${row.planned} ${row.planned === 1 ? "run" : "runs"}`;
  if (!showActual) return `${runs} planned, ${formatDistance(row.plannedMetres, unit)}`;
  return `${row.completed} of ${runs} done, ${formatDistance(row.actualMetres, unit)} of ${formatDistance(row.plannedMetres, unit)}`;
}

/** "Average feeling 6.5 of 10", or why there is none. */
export function feelingsText(row: Pick<PlanWeekRow, "feelingCount" | "averageFeeling">): string {
  if (row.averageFeeling === null) return "No feelings logged";
  return `Average feeling ${row.averageFeeling} of 10`;
}

type Props = {
  /** One row per week, latest first, as planWeekRows returns them. The strip shows them first week on the left. */
  rows: readonly PlanWeekRow[];
  /** The week to show in the week view. Its chip is pressed. */
  selectedWeekStart?: DateKey;
  /** Chooses a week. Missing for a read-only strip (the front page sample). */
  onSelect?: (weekStart: DateKey) => void;
  /** Show the completed runs, or the planned ones only. */
  showActual: boolean;
  unit: DistanceUnit;
};

// The plan's weeks in a row, first week on the left, scrolled sideways on a phone. Each week shows its number, its first day and
// its count. Choosing a week shows it in This week, so the strip and the week view are one navigation, not two.
export function PlanWeekStrip({ rows, selectedWeekStart, onSelect, showActual, unit }: Props) {
  const selectedRef = useRef<HTMLLIElement | null>(null);
  useEffect(() => {
    selectedRef.current?.scrollIntoView({ block: "nearest", inline: "center" });
  }, [selectedWeekStart]);

  if (rows.length === 0) return <Text c="dimmed">No weeks to show yet.</Text>;

  const chronological = [...rows].reverse();
  return (
    <Box style={{ overflowX: "auto", WebkitOverflowScrolling: "touch" }}>
      <Box component="ul" style={{ display: "flex", gap: "var(--mantine-spacing-xs)", listStyle: "none", padding: 0, margin: 0, width: "max-content" }}>
        {chronological.map((row, index) => {
          const selected = row.weekStart === selectedWeekStart;
          const label = `Week ${index + 1}, ${formatDayMonth(row.firstDay)} to ${formatDayMonth(row.lastDay)}. ${weekSummaryText(row, showActual, unit)}${row.current ? ". This week" : ""}`;
          const body = (
            <Stack component="span" gap={2} align="flex-start" style={{ textAlign: "left" }}>
              <Text component="span" fw={700} size="sm" c={selected && onSelect ? "inherit" : undefined}>
                Week {index + 1}
              </Text>
              <Text component="span" size="xs" c={selected && onSelect ? "inherit" : "dimmed"}>
                {formatDayMonth(row.firstDay)}
              </Text>
              {showActual && row.planned > 0 ? (
                <Text component="span" size="xs" c={selected && onSelect ? "inherit" : undefined}>
                  <Num>
                    {row.completed} of {row.planned}
                  </Num>
                </Text>
              ) : null}
              {row.current ? (
                <Text component="span" size="xs" fw={600} c={selected && onSelect ? "inherit" : undefined}>
                  This week
                </Text>
              ) : null}
            </Stack>
          );
          return (
            <Box component="li" key={row.weekStart} ref={selected ? selectedRef : undefined} style={{ flex: "0 0 auto" }}>
              {onSelect ? (
                <Button
                  variant={selected ? "filled" : "default"}
                  aria-pressed={selected}
                  aria-label={label}
                  onClick={() => onSelect(row.weekStart)}
                  h="auto"
                  py="xs"
                  px="sm"
                  style={{ minWidth: 104, justifyContent: "flex-start" }}
                >
                  {body}
                </Button>
              ) : (
                <Paper withBorder radius="md" p="xs" role="group" aria-label={label} style={{ minWidth: 104 }}>
                  {body}
                </Paper>
              )}
            </Box>
          );
        })}
      </Box>
    </Box>
  );
}
