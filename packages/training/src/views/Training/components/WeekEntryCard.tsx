"use client";

import { Anchor, Box, Group, Paper, Stack, Text } from "@mantine/core";
import { Num, StatusBadge, feelingCaption, formatDistance, formatDuration, type DistanceUnit } from "@milesstill/core";
import { useUnits } from "@milesstill/identity";
import type { DateKey } from "@milesstill/shared";
import { LogSourceBadge } from "../../../components/LogSourceBadge/LogSourceBadge";
import { StrengthSessionFigures } from "../../../components/StrengthSessionFigures/StrengthSessionFigures";
import { WorkoutTypeIcon } from "../../../components/WorkoutTypeIcon/WorkoutTypeIcon";
import { comparePlan, type PlanComparison } from "../../../model/compare";
import { WORKOUT_TYPE_LABELS, zoneLabel } from "../../../model/labels";
import type { DayNotes } from "../../../model/notes";
import { isRunWorkout, type PlannedWorkout } from "../../../model/records";
import type { DayStatus } from "../../../model/status";
import { formatDayMonth, weekdayLabel } from "../../../model/week";
import type { WeekEntry } from "../../../model/weekList";

const STATUS_BADGE: Record<DayStatus, { status: "success" | "warning" | "error" | "info" | "neutral"; label: string }> = {
  done: { status: "success", label: "Done" },
  missed: { status: "error", label: "Missed" },
  today: { status: "info", label: "Today" },
  planned: { status: "neutral", label: "Planned" },
  rest: { status: "neutral", label: "Rest" },
};

const VERDICT_WORDS: Record<PlanComparison["verdict"], string> = {
  "on-plan": "On plan",
  longer: "Longer than planned",
  shorter: "Shorter than planned",
  "cut-short": "Cut short",
};

type Props = {
  entry: WeekEntry;
  /** Opens the workout in full: the plan against the run, how it felt, and the edit links. Missing for a run with no plan. */
  detailHref?: (workoutId: string) => string;
  /** The link to log or edit a strength session on this day (D-123). */
  strengthHref?: (date: DateKey, sessionId?: string) => string;
  /** The day's diary entry, read here for the feeling line. Written on the workout's page. */
  notes?: DayNotes;
};

/** What was planned, in one line, for a workout that has only some of the figures (cross training may have none). */
function plannedFigures(workout: PlannedWorkout, unit: DistanceUnit): string {
  const figures: string[] = [];
  if (workout.distanceMetres !== undefined) figures.push(formatDistance(workout.distanceMetres, unit));
  if (workout.durationSeconds !== undefined) figures.push(formatDuration(workout.durationSeconds));
  if (workout.zone) figures.push(zoneLabel(workout.zone));
  return figures.join(", ");
}

// One workout on the week, in the smallest useful form: what it was, how the run compared, and how it felt. The whole detail
// (the figures, the notes, the edits) is one link away.
export function WeekEntryCard({ entry, detailHref, strengthHref, notes = {} }: Props) {
  const { workout, logs, sessions, date, status } = entry;
  const { units: unit } = useUnits();
  const badge = STATUS_BADGE[status];
  const dateLabel = `${weekdayLabel(date)} ${formatDayMonth(date)}`;
  const isRun = workout !== null && isRunWorkout(workout);
  const isStrength = workout?.type === "strength";
  const title = workout?.title ?? (sessions.length > 0 ? "Strength session" : "Your run");
  const first = logs[0];
  const comparison = first && workout && isRun ? comparePlan(workout, first) : null;
  const opensDetail = Boolean(workout && detailHref);

  return (
    <Paper component="article" withBorder p="md" radius="md" aria-label={`${dateLabel}, ${title}, ${badge.label}`}>
      <Stack gap="xs">
        <Group justify="space-between" align="flex-start" wrap="nowrap" gap="sm">
          <Stack gap={2} style={{ minWidth: 0 }}>
            <Text size="sm" c="dimmed" fw={600}>
              {dateLabel}
            </Text>
            <Group gap={8} wrap="nowrap" align="center">
              {workout ? <WorkoutTypeIcon type={workout.type} size={22} /> : null}
              <Text fw={700} component="h3" m={0} style={{ fontSize: "var(--mantine-font-size-lg)" }}>
                {opensDetail && workout && detailHref ? <Anchor href={detailHref(workout.id)} c="inherit" underline="hover">{title}</Anchor> : title}
              </Text>
            </Group>
            {/* The type is shown when it says more than the title does: "Rest" under "Rest" would only repeat it. */}
            {workout && WORKOUT_TYPE_LABELS[workout.type].toLowerCase() !== workout.title.trim().toLowerCase() ? (
              <Text size="sm" c="dimmed">
                {WORKOUT_TYPE_LABELS[workout.type]}
              </Text>
            ) : null}
          </Stack>
          {/* The badge keeps its words on a narrow phone: it never shrinks, so "Done" is not cut to "DO…". */}
          <Box style={{ flexShrink: 0 }}>
            <StatusBadge status={badge.status}>{badge.label}</StatusBadge>
          </Box>
        </Group>

        {/* The one line that answers "did it match": what was planned, and how the run compared. */}
        {first && isRun ? (
          <Text size="sm">
            <Num>
              Ran {formatDistance(first.distanceMetres, unit)} in {formatDuration(first.durationSeconds)}
            </Num>
            {comparison ? <VerdictText comparison={comparison} /> : null}
          </Text>
        ) : workout && isRun && plannedFigures(workout, unit) ? (
          <Text size="sm" c="dimmed">
            <Num>Plan: {plannedFigures(workout, unit)}</Num>
          </Text>
        ) : null}
        {comparison?.zone ? (
          <Text size="sm" c="dimmed">
            Zone {comparison.zone.actual} ({zoneLabel(comparison.zone.actual)}). The plan had zone {comparison.zone.planned}.
          </Text>
        ) : null}

        {sessions.map((session) => (
          <Stack key={session.id} gap="xs" component="section" aria-label="Strength session" style={{ borderTop: "1px solid var(--milesstill-rule)", paddingTop: "var(--mantine-spacing-sm)" }}>
            <Group justify="space-between" wrap="wrap" gap="sm">
              <Text fw={600}>{session.name ?? "Strength session"}</Text>
              <LogSourceBadge source={session.source} edited={false} />
            </Group>
            <StrengthSessionFigures session={session} />
            {strengthHref && session.source === "manual" ? (
              <Anchor href={strengthHref(date, session.id)} size="sm">
                Edit this session
              </Anchor>
            ) : null}
          </Stack>
        ))}

        {notes.feeling !== undefined ? (
          <Text size="sm" c="dimmed">
            How it felt: <Num>{feelingCaption(notes.feeling)}</Num>
          </Text>
        ) : null}

        <Group gap="md" wrap="wrap">
          {opensDetail && workout && detailHref ? (
            <Anchor href={detailHref(workout.id)} size="sm">
              Open workout
            </Anchor>
          ) : null}
          {strengthHref && isStrength && sessions.length === 0 ? (
            <Anchor href={strengthHref(date)} size="sm">
              Log this session
            </Anchor>
          ) : null}
          {strengthHref && !isStrength && sessions.length === 0 && !isRun ? (
            <Anchor href={strengthHref(date)} size="sm">
              Add a strength session
            </Anchor>
          ) : null}
        </Group>
      </Stack>
    </Paper>
  );
}

function VerdictText({ comparison }: { comparison: PlanComparison }) {
  const cutShort = comparison.verdict === "cut-short";
  return (
    <>
      {" · "}
      <Text component="span" inherit fw={cutShort ? 700 : 600} c={cutShort ? "error" : undefined}>
        {VERDICT_WORDS[comparison.verdict]}
      </Text>
    </>
  );
}
