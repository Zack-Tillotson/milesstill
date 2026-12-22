"use client";

import { useState, type ReactNode } from "react";
import { Badge, Group, Paper, Stack, Text, UnstyledButton } from "@mantine/core";
import { Num, formatDistance, icons, type DistanceUnit } from "@milesstill/core";
import type { PlanWeekRow } from "../../model/planProgress";
import { formatDayMonth, formatWeekRange } from "../../model/week";

type Props = {
  rows: readonly PlanWeekRow[];
  /** Show completed workouts and the feelings summary. A coach's view of a plan shows what is planned only. */
  showActual: boolean;
  /** The details of an expanded week: the workouts in it. */
  renderWeek: (row: PlanWeekRow) => ReactNode;
  /** The unit for the planned distance of a week. */
  unit: DistanceUnit;
};

function workoutsLabel(count: number): string {
  return count === 1 ? "1 workout" : `${count} workouts`;
}

/** "Average feeling 6.5 of 10", or why there is none. */
export function feelingsText(row: Pick<PlanWeekRow, "feelingCount" | "averageFeeling">): string {
  if (row.averageFeeling === null) return "No feelings logged";
  return `Average feeling ${row.averageFeeling} of 10`;
}

function summaryText(row: PlanWeekRow, showActual: boolean, unit: DistanceUnit): string {
  if (showActual) return `${row.completed} of ${row.planned} ${row.planned === 1 ? "workout" : "workouts"} completed`;
  return `${workoutsLabel(row.planned)} planned, ${formatDistance(row.plannedMetres, unit)}`;
}

// The plan by week, as a list: how many workouts were done of those planned, and how the runs felt. A week opens to
// show its workouts. The rows are in the order given, so the caller decides which end is first.
export function PlanWeekCalendar({ rows, showActual, renderWeek, unit }: Props) {
  const [open, setOpen] = useState<ReadonlySet<string>>(new Set());
  const toggle = (weekStart: string) =>
    setOpen((current) => {
      const next = new Set(current);
      if (next.has(weekStart)) next.delete(weekStart);
      else next.add(weekStart);
      return next;
    });

  if (rows.length === 0) return <Text c="dimmed">No weeks to show yet.</Text>;

  return (
    <Stack component="ul" gap="xs" style={{ listStyle: "none", padding: 0, margin: 0 }}>
      {rows.map((row) => {
        const expanded = open.has(row.weekStart);
        const panelId = `week-${row.weekStart}`;
        return (
          <li key={row.weekStart}>
            <Paper withBorder radius="md">
              <UnstyledButton
                onClick={() => toggle(row.weekStart)}
                aria-expanded={expanded}
                aria-controls={panelId}
                style={{ display: "block", width: "100%", padding: "var(--mantine-spacing-sm) var(--mantine-spacing-md)" }}
              >
                <Group justify="space-between" wrap="nowrap" gap="sm" align="flex-start">
                  <Stack gap={2} style={{ minWidth: 0 }}>
                    <Group gap="xs" wrap="wrap">
                      <Text fw={700}>
                        {formatDayMonth(row.firstDay)} to {formatDayMonth(row.lastDay)}
                      </Text>
                      {row.current ? <Badge variant="light" color="gray">This week</Badge> : null}
                    </Group>
                    <Text size="sm">
                      <Num>{summaryText(row, showActual, unit)}</Num>
                    </Text>
                    {showActual ? (
                      <Text size="sm" c="dimmed">
                        <Num>{feelingsText(row)}</Num>
                        {row.feelingCount > 1 ? ` (${row.feelingCount} runs)` : ""}
                      </Text>
                    ) : null}
                  </Stack>
                  {expanded ? <icons.expand size={20} aria-hidden="true" style={{ transform: "rotate(180deg)", flexShrink: 0 }} /> : <icons.expand size={20} aria-hidden="true" style={{ flexShrink: 0 }} />}
                </Group>
              </UnstyledButton>
              {expanded ? (
                <div id={panelId} role="region" aria-label={`Week of ${formatWeekRange(row.weekStart)}`} style={{ padding: "0 var(--mantine-spacing-md) var(--mantine-spacing-md)" }}>
                  {renderWeek(row)}
                </div>
              ) : null}
            </Paper>
          </li>
        );
      })}
    </Stack>
  );
}
