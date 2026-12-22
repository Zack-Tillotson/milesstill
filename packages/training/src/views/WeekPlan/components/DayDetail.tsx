"use client";

import { Anchor, Badge, Button, Group, Paper, Stack, Text, Title } from "@mantine/core";
import { CoachNote } from "@milesstill/core";
import type { DateKey } from "@milesstill/shared";
import { LogSourceBadge } from "../../../components/LogSourceBadge/LogSourceBadge";
import { FlippableRunFigures } from "../../../components/WorkoutUnitToggle/FlippableRunFigures";
import { WORKOUT_TYPE_LABELS } from "../../../model/labels";
import { WorkoutTypeIcon } from "../../../components/WorkoutTypeIcon/WorkoutTypeIcon";
import { logRef } from "../../../model/logRef";
import type { PlannedWorkout, RunLog } from "../../../model/records";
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

type Props = {
  athleteId: string;
  date: DateKey;
  status: DayStatus;
  workouts: PlannedWorkout[];
  logs: RunLog[];
  readOnly: boolean;
  logHref?: (workoutId: string) => string;
  editLogHref?: (logRef: string) => string;
};

// The selected day: its planned workouts (with the coach's note), and the runs logged on it.
export function DayDetail({ athleteId, date, status, workouts, logs, readOnly, logHref, editLogHref }: Props) {
  const logged = logs.length > 0;
  return (
    <Stack component="section" gap="md" aria-labelledby="day-heading">
      <Group gap="sm" align="center">
        <Title order={2} size="h3" id="day-heading">
          {formatLongDate(date)}
        </Title>
        {status === "today" ? <Badge variant="light" color="gray">Today</Badge> : null}
      </Group>
      <Text>{STATUS_TEXT[status]}</Text>

      {workouts.map((workout) => {
        const isRun = workout.type !== "rest";
        const showLogLink = !readOnly && isRun && !logged && logHref;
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

      {/* How the day felt, in the athlete's words, with any photos. Read through the notes, so a coach sees what the athlete wrote. */}
      <DayNotesView athleteId={athleteId} date={date} logs={logs} />

      {workouts.length === 0 && logs.length === 0 ? (
        <Text c="dimmed">No run is planned for this day.</Text>
      ) : null}
    </Stack>
  );
}
