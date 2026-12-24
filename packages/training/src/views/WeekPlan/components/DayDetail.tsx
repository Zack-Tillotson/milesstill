"use client";

import { Anchor, Badge, Button, Group, Paper, Stack, Text, Title } from "@mantine/core";
import { CoachNote } from "@milesstill/core";
import type { DateKey } from "@milesstill/shared";
import { LogSourceBadge } from "../../../components/LogSourceBadge/LogSourceBadge";
import { FlippableRunFigures } from "../../../components/WorkoutUnitToggle/FlippableRunFigures";
import { WORKOUT_TYPE_LABELS } from "../../../model/labels";
import { WorkoutTypeIcon } from "../../../components/WorkoutTypeIcon/WorkoutTypeIcon";
import { logRef } from "../../../model/logRef";
import type { PlannedWorkout, RunLog, StrengthSession } from "../../../model/records";
import { isRunWorkout } from "../../../model/records";
import { StrengthSessionFigures } from "../../../components/StrengthSessionFigures/StrengthSessionFigures";
import type { DayStatus } from "../../../model/status";
import { formatLongDate } from "../../../model/week";
import { isEdited } from "../../../model/runLog";
import { DayNotesView } from "../../DayNotes/DayNotesView";

const STATUS_TEXT: Record<DayStatus, string> = {
  done: "Run logged.",
  missed: "Missed. No run was logged for this day.",
  planned: "Planned. Not logged yet.",
  today: "Today. Not logged yet.",
  rest: "Rest day.",
};

// A day whose only planned work is strength is described as strength, not as a run (D-123).
const STRENGTH_STATUS_TEXT: Partial<Record<DayStatus, string>> = {
  done: "Strength session logged.",
  missed: "Missed. No strength session was logged for this day.",
  planned: "Planned. Not logged yet.",
  today: "Today. Not logged yet.",
};

type Props = {
  athleteId: string;
  date: DateKey;
  status: DayStatus;
  workouts: PlannedWorkout[];
  logs: RunLog[];
  /** The strength sessions on the day (D-123). */
  sessions?: StrengthSession[];
  readOnly: boolean;
  logHref?: (workoutId: string) => string;
  editLogHref?: (logRef: string) => string;
  /** The link to log a strength session on this day, or to edit one (by its id). Not shown when readOnly. */
  strengthHref?: (date: DateKey, sessionId?: string) => string;
};

// The selected day: its planned workouts (with the coach's note), the runs logged on it, and its strength sessions (D-123).
export function DayDetail({ athleteId, date, status, workouts, logs, sessions = [], readOnly, logHref, editLogHref, strengthHref }: Props) {
  const logged = logs.length > 0;
  const strengthOnly = !workouts.some(isRunWorkout) && workouts.some((workout) => workout.type === "strength");
  const statusText = (strengthOnly && STRENGTH_STATUS_TEXT[status]) || STATUS_TEXT[status];
  return (
    <Stack component="section" gap="md" aria-labelledby="day-heading">
      <Group gap="sm" align="center">
        <Title order={2} size="h3" id="day-heading">
          {formatLongDate(date)}
        </Title>
        {status === "today" ? <Badge variant="light" color="gray">Today</Badge> : null}
      </Group>
      <Text>{statusText}</Text>

      {workouts.map((workout) => {
        const isRun = isRunWorkout(workout);
        const showLogLink = !readOnly && isRun && !logged && logHref;
        const showStrengthLink = !readOnly && workout.type === "strength" && sessions.length === 0 && strengthHref;
        return (
          <Paper key={workout.id} withBorder p="md" radius="md">
            <Stack gap="sm">
              <div>
                <Group gap={8} wrap="nowrap">
                  <WorkoutTypeIcon type={workout.type} size={24} />
                  <Text size="sm" c="dimmed" fw={600}>
                    {WORKOUT_TYPE_LABELS[workout.type]}
                  </Text>
                </Group>
                <Text fw={700} component="h3" m={0} style={{ fontSize: "var(--mantine-font-size-lg)" }}>
                  {workout.title}
                </Text>
              </div>
              {isRun && workout.distanceMetres !== undefined && workout.durationSeconds !== undefined ? (
                <FlippableRunFigures distanceMetres={workout.distanceMetres} durationSeconds={workout.durationSeconds} zone={workout.zone} />
              ) : null}
              {workout.notes ? <CoachNote context={workout.title}>{workout.notes}</CoachNote> : null}
              {showLogLink ? (
                <Group>
                  <Button component="a" href={logHref(workout.id)} size="md">
                    Log this run
                  </Button>
                </Group>
              ) : null}
              {showStrengthLink ? (
                <Group>
                  <Button component="a" href={strengthHref(date)} size="md">
                    Log this session
                  </Button>
                </Group>
              ) : null}
            </Stack>
          </Paper>
        );
      })}

      {logs.map((log) => (
        <Paper key={log.id} withBorder p="md" radius="md">
          <Stack gap="sm">
            <Group gap="sm" justify="space-between" wrap="wrap">
              <Text fw={700} component="h3" m={0} style={{ fontSize: "var(--mantine-font-size-lg)" }}>
                Your run
              </Text>
              <LogSourceBadge source={log.source} edited={isEdited(log)} />
            </Group>
            <FlippableRunFigures distanceMetres={log.distanceMetres} durationSeconds={log.durationSeconds} zone={log.zone} />
            {editLogHref && !readOnly ? (
              <Anchor href={editLogHref(logRef(log.date, log.id))} size="sm">
                Edit this run
              </Anchor>
            ) : null}
          </Stack>
        </Paper>
      ))}

      {sessions.map((session) => (
        <Paper key={session.id} withBorder p="md" radius="md" aria-label="Strength session">
          <Stack gap="sm">
            <Group gap="sm" justify="space-between" wrap="wrap">
              <Text fw={700} component="h3" m={0} style={{ fontSize: "var(--mantine-font-size-lg)" }}>
                {session.name ?? "Strength session"}
              </Text>
              <LogSourceBadge source={session.source} edited={false} />
            </Group>
            <StrengthSessionFigures session={session} />
            {strengthHref && !readOnly && session.source === "manual" ? (
              <Anchor href={strengthHref(date, session.id)} size="sm">
                Edit this session
              </Anchor>
            ) : null}
          </Stack>
        </Paper>
      ))}

      {strengthHref && !readOnly ? (
        <Anchor href={strengthHref(date)} size="sm">
          Add a strength session
        </Anchor>
      ) : null}

      {/* How the day felt, in the athlete's words, with any photos. Read through the notes, so a coach sees what the athlete wrote. */}
      <DayNotesView athleteId={athleteId} date={date} logs={logs} />

      {workouts.length === 0 && logs.length === 0 && sessions.length === 0 ? (
        <Text c="dimmed">No run is planned for this day.</Text>
      ) : null}
    </Stack>
  );
}
