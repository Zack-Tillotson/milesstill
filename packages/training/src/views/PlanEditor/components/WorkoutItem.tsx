"use client";

import { Button, Group, Paper, Stack, Text } from "@mantine/core";
import { icons } from "@milesstill/core";
import { WORKOUT_TYPE_LABELS } from "../../../model/labels";
import type { EditorWorkout, WorkoutErrors } from "../../../model/planForm";
import { workoutFigures } from "./workoutText";
import { WorkoutTypeIcon } from "../../../components/WorkoutTypeIcon/WorkoutTypeIcon";
import { useUnits } from "@milesstill/identity";

type Props = {
  workout: EditorWorkout;
  errors?: WorkoutErrors;
  /** Show the errors. They appear after the first save attempt. */
  showErrors: boolean;
  onEdit: () => void;
};

// One workout in the week: its type, title and figures. Edit opens the workout dialog, where it can be removed.
export function WorkoutItem({ workout, errors, showErrors, onEdit }: Props) {
  const messages = errors ? Object.values(errors).filter((m): m is string => typeof m === "string") : [];
  const { units } = useUnits();
  const figures = workoutFigures(workout, units);
  const title = workout.title.trim() || "Untitled workout";
  return (
    <Paper component="article" withBorder p="sm" radius="sm" aria-label={`${title}, ${WORKOUT_TYPE_LABELS[workout.type]}`}>
      <Stack gap={4}>
        <Group justify="space-between" align="flex-start" wrap="nowrap" gap="xs">
          <Stack gap={2} style={{ minWidth: 0 }}>
            <Group gap={6} wrap="nowrap">
              <WorkoutTypeIcon type={workout.type} size={16} />
              <Text size="xs" c="dimmed" fw={600}>
                {WORKOUT_TYPE_LABELS[workout.type]}
              </Text>
            </Group>
            <Text fw={700}>{title}</Text>
            <Text size="sm">{figures.length > 0 ? figures.join(", ") : "No distance or time"}</Text>
          </Stack>
          <Button
            variant="default"
            size="xs"
            aria-label={`Edit ${title}`}
            leftSection={<icons.edit aria-hidden="true" size={14} weight="bold" />}
            style={{ flexShrink: 0 }}
            onClick={onEdit}
          >
            Edit
          </Button>
        </Group>
        {showErrors && messages.length > 0 ? (
          <Text size="sm" c="error">
            This workout needs a fix: {messages[0]}
          </Text>
        ) : null}
      </Stack>
    </Paper>
  );
}
