"use client";

import { Paper, Stack, Text } from "@mantine/core";
import { CoachNote } from "@milesstill/core";
import { WORKOUT_TYPE_LABELS } from "../../../model/labels";
import type { EditorWorkout } from "../../../model/planForm";
import { workoutFigures, dayLabel } from "./workoutText";
import { useUnits } from "@milesstill/identity";

type Props = { workouts: EditorWorkout[] };

// The workouts in date order, as the athlete will see them once the plan is assigned. A list, not the week view:
// it shows what the athlete reads, and it needs no athlete data.
export function AthletePreview({ workouts }: Props) {
  const { units } = useUnits();
  const ordered = [...workouts].sort((a, b) => a.date.localeCompare(b.date));
  if (ordered.length === 0) {
    return <Text c="dimmed">No workouts yet. The athlete sees each workout once you add it and assign the plan.</Text>;
  }
  return (
    <Stack component="ol" gap="sm" aria-label="Workouts, in date order" style={{ listStyle: "none", padding: 0, margin: 0 }}>
      {ordered.map((workout) => {
        const figures = workoutFigures(workout, units);
        return (
          <Paper component="li" key={workout.key} withBorder p="sm" radius="md">
            <Stack gap={4}>
              <Text size="xs" c="dimmed" fw={600}>
                {dayLabel(workout.date)}, {WORKOUT_TYPE_LABELS[workout.type]}
              </Text>
              <Text fw={700}>{workout.title.trim() || "Untitled workout"}</Text>
              <Text size="sm">{figures.length > 0 ? figures.join(", ") : "No distance or time"}</Text>
              {workout.notes.trim() ? <CoachNote context={workout.title.trim() || "Workout"}>{workout.notes.trim()}</CoachNote> : null}
            </Stack>
          </Paper>
        );
      })}
    </Stack>
  );
}
