"use client";

import { useState } from "react";
import { Alert, Box, Button, Group, Paper, Stack, Text } from "@mantine/core";
import { formatDistance, icons, type DistanceUnit } from "@milesstill/core";
import { useUnits } from "@milesstill/identity";
import { isDateKey, type DateKey } from "@milesstill/shared";
import { formatDayMonth, formatWeekRange, weekdayLabel, weekDays } from "../../../model/week";
import { planWeeks, workoutsOn } from "../../../model/planGrid";
import { weekPlanTotals } from "../../../model/planProgress";
import type { DateRange } from "../../../model/records";
import type { EditorWorkout, WorkoutErrors } from "../../../model/planForm";
import type { WorkoutInput } from "../../../model/planEditor";
import { newWorkoutInput, WorkoutDialog, workoutInputOf } from "./WorkoutDialog";
import { WorkoutItem } from "./WorkoutItem";
import { dayLabel } from "./workoutText";

type Props = {
  /** The plan's dates, or null when they are not valid. The weeks are not drawn then. */
  range: DateRange | null;
  workouts: EditorWorkout[];
  errors: Record<string, WorkoutErrors>;
  /** Show the errors. They appear after the first save attempt. */
  showErrors: boolean;
  /** One workout for an edit; one per date when an addition repeats. */
  onSave: (workouts: WorkoutInput[]) => void;
  onRemove: (key: string) => void;
};

type Dialog = { mode: "add"; date: string } | { mode: "edit"; workout: EditorWorkout };

// "3 workouts, 24.0 km planned", or "Nothing planned", for the week's days. Rest days are not workouts.
function weekTotalsText(workouts: readonly EditorWorkout[], days: readonly DateKey[], unit: DistanceUnit): string {
  const planned = workouts.filter((w) => isDateKey(w.date)).map((w) => ({ date: w.date as DateKey, type: w.type, distanceMetres: w.distanceMetres }));
  const totals = weekPlanTotals(planned, days);
  if (totals.workouts === 0) return "Nothing planned";
  const count = `${totals.workouts} ${totals.workouts === 1 ? "workout" : "workouts"}`;
  return totals.metres > 0 ? `${count}, ${formatDistance(totals.metres, unit)} planned` : count;
}

// The plan's weeks, one block per week, with a day per row (FR-005). A workout is added to a day, edited in the
// dialog, and removed from there. Workouts that do not fall on a day of the plan are listed below the weeks.
export function WeekStructureEditor({ range, workouts, errors, showErrors, onSave, onRemove }: Props) {
  const [dialog, setDialog] = useState<Dialog | null>(null);
  const { units } = useUnits();

  const weeks = range ? planWeeks(range) : [];
  const gridDays = new Set(weeks.flatMap((week) => week.days.map((day) => day.date)));
  const unplaced = workouts.filter((workout) => !isDateKey(workout.date) || !gridDays.has(workout.date));

  function dialogFor(current: Dialog) {
    if (current.mode === "add") {
      return { heading: "Add a workout", initial: newWorkoutInput(current.date), onRemove: undefined };
    }
    return {
      heading: "Edit workout",
      initial: workoutInputOf(current.workout),
      onRemove: () => {
        onRemove(current.workout.key);
        setDialog(null);
      },
    };
  }

  function renderItem(workout: EditorWorkout) {
    return (
      <WorkoutItem
        key={workout.key}
        workout={workout}
        errors={errors[workout.key]}
        showErrors={showErrors}
        onEdit={() => setDialog({ mode: "edit", workout })}
      />
    );
  }

  const active = dialog ? dialogFor(dialog) : null;

  return (
    <Stack gap="md">
      {!range ? (
        <Alert color="gray" variant="light">
          Set a start date and an end date to lay out the weeks. A plan can run for 52 weeks at most.
        </Alert>
      ) : null}

      {weeks.map((week, index) => (
        <Paper key={week.weekStart} component="section" withBorder radius="md" p="sm" aria-label={`Week ${index + 1}, ${formatWeekRange(week.weekStart)}`}>
          <Stack gap="sm">
            <Stack gap={2}>
              <Text fw={700} size="sm">
                Week {index + 1}, {formatWeekRange(week.weekStart)}
              </Text>
              <Text size="sm" c="dimmed">
                {weekTotalsText(workouts, weekDays(week.weekStart), units)}
              </Text>
            </Stack>
            {week.days.map((day) => {
              const items = workoutsOn(workouts, day.date);
              return (
                <Group key={day.date} align="flex-start" wrap="nowrap" gap="sm" component="div">
                  <Box w={76} style={{ flexShrink: 0 }}>
                    <Text size="sm" fw={600} c={day.inPlan ? undefined : "dimmed"}>
                      {weekdayLabel(day.date)}
                    </Text>
                    <Text size="xs" c="dimmed">
                      {formatDayMonth(day.date)}
                    </Text>
                  </Box>
                  <Stack gap="xs" style={{ flex: 1, minWidth: 0 }}>
                    {!day.inPlan && items.length === 0 ? (
                      <Text size="xs" c="dimmed">
                        Outside the plan
                      </Text>
                    ) : null}
                    {items.map(renderItem)}
                    {day.inPlan ? (
                      <Group>
                        <Button
                          variant="subtle"
                          size="xs"
                          aria-label={`Add a workout on ${weekdayLabel(day.date)} ${formatDayMonth(day.date)}`}
                          leftSection={<icons.add aria-hidden="true" size={14} weight="bold" />}
                          onClick={() => setDialog({ mode: "add", date: day.date })}
                        >
                          Add workout
                        </Button>
                      </Group>
                    ) : null}
                  </Stack>
                </Group>
              );
            })}
          </Stack>
        </Paper>
      ))}

      {unplaced.length > 0 ? (
        <Stack component="section" gap="sm" aria-labelledby="unplaced-heading">
          <Text id="unplaced-heading" fw={700} size="sm">
            Not on a day of the plan
          </Text>
          <Text size="sm" c="dimmed">
            These workouts fall outside the plan's dates. Move them to a day inside the plan, or remove them.
          </Text>
          {unplaced.map((workout) => (
            <Stack key={workout.key} gap={4}>
              <Text size="xs" c="dimmed">
                {dayLabel(workout.date)}
              </Text>
              {renderItem(workout)}
            </Stack>
          ))}
        </Stack>
      ) : null}

      {active ? (
        <WorkoutDialog
          key={dialog?.mode === "edit" ? dialog.workout.key : `add-${dialog?.mode === "add" ? dialog.date : ""}`}
          heading={active.heading}
          initial={active.initial}
          range={range}
          repeatable={dialog?.mode === "add"}
          onClose={() => setDialog(null)}
          onRemove={active.onRemove}
          onSave={(workouts) => {
            onSave(workouts);
            setDialog(null);
          }}
        />
      ) : null}
    </Stack>
  );
}
