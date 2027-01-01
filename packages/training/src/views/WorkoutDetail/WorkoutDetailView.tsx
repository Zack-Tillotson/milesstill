"use client";

import { useState, type ReactNode } from "react";
import { Anchor, Button, Group, Paper, Stack, Text } from "@mantine/core";
import { EmptyState, ErrorState, LoadingState, Num, PageHeader, TrainingNote, formatDistance, formatDuration, icons, type DistanceUnit } from "@milesstill/core";
import { useSession } from "@milesstill/identity";
import { dateKeyOf, type DateKey } from "@milesstill/shared";
import { RunFigures } from "../../components/RunFigures/RunFigures";
import { RunNotes } from "../../components/RunNotes/RunNotes";
import { WorkoutUnitToggle } from "../../components/WorkoutUnitToggle/WorkoutUnitToggle";
import { useWorkoutUnit } from "../../components/WorkoutUnitToggle/useWorkoutUnit";
import { useAsyncValue, useLiveValue } from "../../hooks/useData";
import { DAY_STATUS_LABELS, WORKOUT_TYPE_LABELS, zoneLabel } from "../../model/labels";
import { comparePlan, type PlanComparison } from "../../model/compare";
import { logRef } from "../../model/logRef";
import type { DayNotes } from "../../model/notes";
import { isRunWorkout, type PlannedWorkout, type RunLog } from "../../model/records";
import { dayStatusFor, type DayStatus } from "../../model/status";
import { formatLongDate } from "../../model/week";
import { useTrainingPorts } from "../../TrainingProvider";

export type WorkoutDetailViewProps = {
  /** The planned workout (`?w=`). */
  workoutId: string;
  /** Where "Back to this week" goes. */
  backHref?: string;
  /** The link to log a run for this workout by hand. Shown when the workout has no run yet. */
  logHref?: (workoutId: string) => string;
  /** The link to edit a run, from its `logRef` (see model/logRef.ts). */
  editLogHref?: (logRef: string) => string;
  /** The link to log or edit a strength session on the workout's day (D-123). */
  strengthHref?: (date: DateKey, sessionId?: string) => string;
};

// One planned workout, in full (FR-008, FR-009). The plan and the run side by side, the verdict on the run against the plan,
// and the day's diary entry, where "What happened?" leads when a run was cut short. Opened from a card on This week.
export function WorkoutDetailView({ workoutId, backHref = "/app/", logHref, editLogHref, strengthHref }: WorkoutDetailViewProps) {
  const ports = useTrainingPorts();
  const session = useSession();
  const athleteId = session.uid;
  const workout = useAsyncValue(() => ports.plans.getWorkout(athleteId, workoutId), `workout|${athleteId}|${workoutId}`);

  if (workout.loading) return <Shell backHref={backHref}><LoadingState label="Loading this workout" /></Shell>;
  if (workout.error) {
    return (
      <Shell backHref={backHref}>
        <ErrorState message="This workout could not be loaded. Check your connection and try again." onRetry={workout.retry} />
      </Shell>
    );
  }
  if (!workout.data) {
    return (
      <Shell backHref={backHref}>
        <EmptyState
          icon={<icons.plan size={40} weight="duotone" />}
          title="This workout is not in your plan"
          description="It may have been changed or removed when the plan was saved."
        />
      </Shell>
    );
  }
  return (
    <Shell backHref={backHref} workout={workout.data}>
      <WorkoutDetail workout={workout.data} athleteId={athleteId} logHref={logHref} editLogHref={editLogHref} strengthHref={strengthHref} />
    </Shell>
  );
}

function Shell({ backHref, workout, children }: { backHref: string; workout?: PlannedWorkout; children: ReactNode }) {
  return (
    <Stack gap="lg">
      <PageHeader
        title={workout?.title ?? "Workout"}
        description={workout ? `${WORKOUT_TYPE_LABELS[workout.type]} on ${formatLongDate(workout.date)}` : undefined}
        back={
          <Anchor href={backHref} size="sm">
            Back to this week
          </Anchor>
        }
      />
      {children}
    </Stack>
  );
}

// What the plan asked for, in one line, for a workout that has only some of the figures.
function plannedFigures(workout: PlannedWorkout, unit: DistanceUnit): string[] {
  const figures: string[] = [];
  if (workout.distanceMetres !== undefined) figures.push(formatDistance(workout.distanceMetres, unit));
  if (workout.durationSeconds !== undefined) figures.push(formatDuration(workout.durationSeconds));
  if (workout.zone) figures.push(zoneLabel(workout.zone));
  return figures;
}

function verdictText(comparison: PlanComparison): string {
  const over = Math.abs(comparison.percent);
  const basis = comparison.basis === "distance" ? "distance" : "time";
  switch (comparison.verdict) {
    case "on-plan":
      return `On plan. Within 10% of the planned ${basis}.`;
    case "longer":
      return `Longer than planned: ${over}% over the planned ${basis}.`;
    case "shorter":
      return `Shorter than planned: ${over}% under the planned ${basis}.`;
    case "cut-short":
      return `Cut short: ${over}% under the planned ${basis}.`;
  }
}

function WorkoutDetail({
  workout,
  athleteId,
  logHref,
  editLogHref,
  strengthHref,
}: {
  workout: PlannedWorkout;
  athleteId: string;
  logHref?: (workoutId: string) => string;
  editLogHref?: (logRef: string) => string;
  strengthHref?: (date: DateKey, sessionId?: string) => string;
}) {
  const ports = useTrainingPorts();
  const { unit, flip } = useWorkoutUnit();
  const [today] = useState<DateKey>(() => dateKeyOf(new Date()));
  const date = workout.date;

  const logs = useLiveValue<RunLog[]>(
    (onData, onError) => ports.logs.subscribeLogs(athleteId, date, date, onData, onError),
    `workout-logs|${athleteId}|${date}`,
  );
  const diary = useLiveValue<Map<DateKey, DayNotes>>(
    (onData, onError) => ports.diary.subscribe(athleteId, date, date, onData, onError),
    `workout-diary|${athleteId}|${date}`,
  );

  if (logs.loading || diary.loading) return <LoadingState label="Loading this workout" />;
  if (logs.error || diary.error) {
    return (
      <ErrorState
        message="This workout's run or notes could not be loaded. Check your connection and try again."
        onRetry={() => {
          logs.retry();
          diary.retry();
        }}
      />
    );
  }

  const dayLogs = logs.data ?? [];
  const dayNotes = diary.data?.get(date) ?? {};
  const status: DayStatus = workout.type === "rest" && dayLogs.length === 0 ? "rest" : dayStatusFor(date, [workout], dayLogs, today);
  const isRun = isRunWorkout(workout);
  const first = dayLogs[0];
  const comparison = first && isRun ? comparePlan(workout, first) : null;
  const planned = plannedFigures(workout, unit);

  return (
    <Stack gap="lg">
      <Group justify="space-between" align="center" gap="sm" wrap="wrap">
        <Text fw={600} size="sm">
          {DAY_STATUS_LABELS[status]}
        </Text>
        <WorkoutUnitToggle unit={unit} onFlip={flip} />
      </Group>

      <Paper component="section" withBorder p="md" radius="md" aria-labelledby="planned-heading">
        <Stack gap="sm">
          <Text id="planned-heading" component="h2" fw={700} m={0}>
            Planned
          </Text>
          {planned.length > 0 ? (
            <Text>
              <Num>{planned.join(", ")}</Num>
            </Text>
          ) : (
            <Text c="dimmed" size="sm">
              The plan gives no distance or time for this workout.
            </Text>
          )}
          {workout.notes ? <TrainingNote context={workout.title}>{workout.notes}</TrainingNote> : null}
        </Stack>
      </Paper>

      <Paper component="section" withBorder p="md" radius="md" aria-labelledby="run-heading">
        <Stack gap="md">
          <Text id="run-heading" component="h2" fw={700} m={0}>
            Your run
          </Text>

          {dayLogs.length === 0 ? (
            isRun ? (
              <Stack gap="sm">
                <Text c="dimmed" size="sm">
                  No run is logged for this workout yet. Garmin runs arrive when they are imported. Add one here if Garmin did not record it.
                </Text>
                {logHref ? (
                  <Group>
                    <Button component="a" href={logHref(workout.id)} variant="default" size="sm" leftSection={<icons.log aria-hidden="true" size={16} />}>
                      Add this run by hand
                    </Button>
                  </Group>
                ) : null}
              </Stack>
            ) : (
              <Text c="dimmed" size="sm">
                This is not a run.
              </Text>
            )
          ) : (
            dayLogs.map((log) => (
              <Stack key={log.id} gap="xs" component="section" aria-label={log.source === "garmin" ? "From Garmin" : "Your run"}>
                <Text fw={600} size="sm">
                  {log.source === "garmin" ? "From Garmin" : "Logged by you"}
                </Text>
                <RunFigures distanceMetres={log.distanceMetres} durationSeconds={log.durationSeconds} zone={log.zone} unit={unit} />
                {log === first && comparison ? <Comparison comparison={comparison} /> : null}
                {editLogHref ? (
                  <Anchor href={editLogHref(logRef(log.date, log.id))} size="sm">
                    Edit this run
                  </Anchor>
                ) : null}
              </Stack>
            ))
          )}
        </Stack>
      </Paper>

      {strengthHref && workout.type === "strength" ? (
        <Anchor href={strengthHref(date)} size="sm">
          Log this strength session
        </Anchor>
      ) : null}

      <div id="how-it-felt">
        <RunNotes
          athleteId={athleteId}
          notes={dayNotes}
          runPending={isRun && dayLogs.length === 0}
          title="How it felt"
          emptyText="Add how it felt, and anything that happened."
          onSave={(value) => ports.diary.save(athleteId, date, value)}
        />
      </div>
    </Stack>
  );
}

// The verdict on the run, and a soft line on the zone. Cut short names the way to say what happened.
function Comparison({ comparison }: { comparison: PlanComparison }) {
  return (
    <Stack gap={4}>
      <Text size="sm" fw={600} c={comparison.verdict === "cut-short" ? "error" : undefined}>
        {verdictText(comparison)}
        {comparison.verdict === "cut-short" ? (
          <>
            {" "}
            <Anchor href="#how-it-felt" size="sm">
              What happened?
            </Anchor>
          </>
        ) : null}
      </Text>
      {comparison.zone ? (
        <Text size="sm" c="dimmed">
          Heart-rate zone: {zoneLabel(comparison.zone.actual)}. The plan had {zoneLabel(comparison.zone.planned)}.
        </Text>
      ) : null}
    </Stack>
  );
}
