"use client";

import { Anchor, Box, Group, Paper, Stack, Text } from "@mantine/core";
import { CoachNote, Num, StatusBadge, formatDistance, formatDuration, type DistanceUnit } from "@milesstill/core";
import { LogSourceBadge } from "../../../components/LogSourceBadge/LogSourceBadge";
import { RunNotes } from "../../../components/RunNotes/RunNotes";
import { RunFigures } from "../../../components/RunFigures/RunFigures";
import { WorkoutUnitToggle } from "../../../components/WorkoutUnitToggle/WorkoutUnitToggle";
import { useWorkoutUnit } from "../../../components/WorkoutUnitToggle/useWorkoutUnit";
import { WorkoutTypeIcon } from "../../../components/WorkoutTypeIcon/WorkoutTypeIcon";
import { WORKOUT_TYPE_LABELS, zoneLabel } from "../../../model/labels";
import { logRef } from "../../../model/logRef";
import type { DayNotes } from "../../../model/notes";
import type { DateKey } from "@milesstill/shared";
import { isRunWorkout, type PlannedWorkout } from "../../../model/records";
import { StrengthSessionFigures } from "../../../components/StrengthSessionFigures/StrengthSessionFigures";
import { isEdited } from "../../../model/runLog";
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

type Props = {
  /** The athlete whose week this is. Their notes' photos are opened on their behalf. */
  athleteId: string;
  entry: WeekEntry;
  readOnly: boolean;
  logHref?: (workoutId: string) => string;
  editLogHref?: (logRef: string) => string;
  /** The link to log or edit a strength session on this day (D-123). Not shown when readOnly. */
  strengthHref?: (date: DateKey, sessionId?: string) => string;
  /** The athlete's notes on this day: how it felt, and a comment. They are shown apart from the run's figures. */
  notes?: DayNotes;
  /** Saves the notes. Missing when the viewer cannot change them (a coach). */
  onSaveNotes?: (notes: DayNotes | null) => Promise<void>;
};

// What the coach planned, in one line, for a workout that has only some of the figures (cross training may have none).
function plannedFigures(workout: PlannedWorkout, unit: DistanceUnit): string[] {
  const figures: string[] = [];
  if (workout.distanceMetres !== undefined) figures.push(formatDistance(workout.distanceMetres, unit));
  if (workout.durationSeconds !== undefined) figures.push(formatDuration(workout.durationSeconds));
  if (workout.zone) figures.push(zoneLabel(workout.zone));
  return figures;
}

// One workout in the week: the day it falls on, its type and title, what was planned, the coach's note, and the run
// logged against it. Runs come from Garmin; when one is missing the athlete can add it by hand from here.
export function WeekEntryCard({ athleteId, entry, readOnly, logHref, editLogHref, strengthHref, notes = {}, onSaveNotes }: Props) {
  const { workout, logs, sessions, date, status } = entry;
  // The figures show in the viewer's unit, and this workout can be flipped without changing that setting.
  const { unit, flip } = useWorkoutUnit();
  const badge = STATUS_BADGE[status];
  const dateLabel = `${weekdayLabel(date)} ${formatDayMonth(date)}`;
  const isRest = workout?.type === "rest";
  const isRun = workout !== null && isRunWorkout(workout);
  const isStrength = workout?.type === "strength";
  const canLog = !readOnly && isRun && logs.length === 0 && Boolean(logHref);
  const title = workout?.title ?? (sessions.length > 0 ? "Strength session" : "Your run");
  // Notes belong to a run that has happened or is due: a planned run today or earlier, or any logged run. A future run has none.
  const notesApply = logs.length > 0 || (isRun && status !== "planned");
  // Only a workout with a distance or a time, or a logged run, has figures to show in a unit.
  const hasFigures = logs.length > 0 || (isRun && (workout.distanceMetres !== undefined || workout.durationSeconds !== undefined));

  return (
    <Paper component="article" withBorder p="md" radius="md" aria-label={`${dateLabel}, ${title}, ${badge.label}`}>
      <Stack gap="sm">
        <Group justify="space-between" align="flex-start" wrap="nowrap" gap="sm">
          <Stack gap={2} style={{ minWidth: 0 }}>
            <Text size="sm" c="dimmed" fw={600}>
              {dateLabel}
            </Text>
            <Group gap={8} wrap="nowrap" align="center">
              {workout ? <WorkoutTypeIcon type={workout.type} size={24} /> : null}
              <Text fw={700} component="h3" m={0} style={{ fontSize: "var(--mantine-font-size-lg)" }}>
                {title}
              </Text>
            </Group>
            {workout ? (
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

        {/* A strength workout has no distance: its figures are its sessions, below (D-123). */}
        {workout && isRun ? (
          workout.distanceMetres !== undefined && workout.durationSeconds !== undefined ? (
            <RunFigures distanceMetres={workout.distanceMetres} durationSeconds={workout.durationSeconds} zone={workout.zone} unit={unit} />
          ) : plannedFigures(workout, unit).length > 0 ? (
            <Text fw={700}>
              <Num>{plannedFigures(workout, unit).join(", ")}</Num>
            </Text>
          ) : null
        ) : null}

        {hasFigures ? <WorkoutUnitToggle unit={unit} onFlip={flip} /> : null}

        {sessions.map((session) => (
          <Stack key={session.id} gap="xs" component="section" aria-label="Strength session" style={{ borderTop: "1px solid var(--milesstill-rule)", paddingTop: "var(--mantine-spacing-sm)" }}>
            <Group justify="space-between" wrap="wrap" gap="sm">
              <Text fw={600}>{session.name ?? "Strength session"}</Text>
              <LogSourceBadge source={session.source} edited={false} />
            </Group>
            <StrengthSessionFigures session={session} />
            {strengthHref && !readOnly && session.source === "manual" ? (
              <Anchor href={strengthHref(date, session.id)} size="sm">
                Edit this session
              </Anchor>
            ) : null}
          </Stack>
        ))}

        {workout?.notes ? <CoachNote context={workout.title}>{workout.notes}</CoachNote> : null}

        {logs.map((log) => (
          <Stack key={log.id} gap="xs" component="section" aria-label={log.source === "garmin" ? "From Garmin" : "Your run"} style={{ borderTop: "1px solid var(--milesstill-rule)", paddingTop: "var(--mantine-spacing-sm)" }}>
            <Group justify="space-between" wrap="wrap" gap="sm">
              <Text fw={600}>{log.source === "garmin" ? "From Garmin" : "Your run"}</Text>
              <LogSourceBadge source={log.source} edited={isEdited(log)} />
            </Group>
            <RunFigures distanceMetres={log.distanceMetres} durationSeconds={log.durationSeconds} zone={log.zone} unit={unit} />
            {editLogHref && !readOnly ? (
              <Anchor href={editLogHref(logRef(log.date, log.id))} size="sm">
                Edit this run
              </Anchor>
            ) : null}
          </Stack>
        ))}

        {notesApply ? (
          <div style={{ borderTop: "1px solid var(--milesstill-rule)", paddingTop: "var(--mantine-spacing-sm)" }}>
            <RunNotes athleteId={athleteId} notes={notes} onSave={readOnly ? undefined : onSaveNotes} runPending={logs.length === 0} />
          </div>
        ) : null}

        {/* A run normally arrives from Garmin. Adding one by hand is the way for a run Garmin did not record, so it is a quiet link. */}
        {canLog && workout && logHref ? (
          <Anchor href={logHref(workout.id)} size="sm">
            Add this run by hand
          </Anchor>
        ) : null}

        {/* A strength workout is done by a session on its day. Until one is logged, the athlete can log it from here. */}
        {!readOnly && strengthHref && isStrength && sessions.length === 0 ? (
          <Anchor href={strengthHref(date)} size="sm">
            Log this session
          </Anchor>
        ) : null}
        {!readOnly && strengthHref && !isStrength && sessions.length === 0 && !isRun ? (
          <Anchor href={strengthHref(date)} size="sm">
            Add a strength session
          </Anchor>
        ) : null}
      </Stack>
    </Paper>
  );
}
