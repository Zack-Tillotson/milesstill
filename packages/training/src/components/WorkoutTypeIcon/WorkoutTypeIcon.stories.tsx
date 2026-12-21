import { Group, Stack, Text } from "@mantine/core";
import { WORKOUT_TYPE_LABELS } from "../../model/labels";
import { WORKOUT_TYPES } from "../../model/records";
import { WorkoutTypeIcon } from "./WorkoutTypeIcon";

// Local story types: the training package has no Storybook dependency.
export default {
  title: "Training/Components/WorkoutTypeIcon",
  component: WorkoutTypeIcon,
  args: { type: "easy", size: 24 },
};

export const Default = {};

// Every kind of workout, each with its own icon and its name beside it.
export const AllTypes = {
  render: () => (
    <Stack gap="sm">
      {WORKOUT_TYPES.map((type) => (
        <Group key={type} gap="sm">
          <WorkoutTypeIcon type={type} size={24} />
          <Text>{WORKOUT_TYPE_LABELS[type]}</Text>
        </Group>
      ))}
    </Stack>
  ),
};

export const Sizes = {
  render: () => (
    <Group align="flex-end" gap="md">
      <WorkoutTypeIcon type="long" size={16} />
      <WorkoutTypeIcon type="long" size={20} />
      <WorkoutTypeIcon type="long" size={24} />
      <WorkoutTypeIcon type="long" size={32} />
    </Group>
  ),
};
