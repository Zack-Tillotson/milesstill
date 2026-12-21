import type { ReactNode } from "react";
import { Box } from "@mantine/core";
import { ProgressView, type ProgressViewProps } from "./ProgressView";
import { TrainingStory } from "../../memory/StoryProviders";
import { createMemoryTrainingPorts } from "../../memory/memoryTraining";
import { demoIds, demoTraining } from "../../memory/demo";
import type { TrainingPorts } from "../../ports";

type Args = ProgressViewProps & { ports: TrainingPorts };

const demo = createMemoryTrainingPorts(demoTraining);
const never: TrainingPorts = {
  ...demo,
  plans: { ...demo.plans, subscribeWorkouts: () => () => undefined },
  logs: { ...demo.logs, subscribeLogs: () => () => undefined },
};
const failing: TrainingPorts = {
  ...demo,
  plans: {
    ...demo.plans,
    subscribeWorkouts: (_a, _f, _t, _d, onError) => {
      queueMicrotask(() => onError?.(new Error("Offline")));
      return () => undefined;
    },
  },
};

const meta = {
  title: "Training/Views/Progress",
  component: ProgressView,
  args: { ports: demo },
  argTypes: { ports: { control: false, table: { disable: true } } },
  decorators: [
    (Story: () => ReactNode) => (
      <Box maw={390}>
        <Story />
      </Box>
    ),
  ],
  render: ({ ports, ...args }: Args) => (
    <TrainingStory ports={ports} uid={demoIds.athlete}>
      <ProgressView {...args} />
    </TrainingStory>
  ),
};

export default meta;

/** Twelve weeks of planned and actual distance, the summary row, and the figures as a table. */
export const Default = {};

/** Nothing planned and nothing logged yet. */
export const EmptyProgress = {
  args: { ports: createMemoryTrainingPorts({}) },
};

export const Loading = {
  args: { ports: never },
};

export const ErrorState = {
  args: { ports: failing },
};
