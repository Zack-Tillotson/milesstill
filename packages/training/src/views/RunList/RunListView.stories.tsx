import type { ReactNode } from "react";
import { Box } from "@mantine/core";
import { dateKeyOf, addDays } from "@milesstill/shared";
import { RunListView, type RunListViewProps } from "./RunListView";
import { TrainingStory } from "../../memory/StoryProviders";
import { createMemoryTrainingPorts } from "../../memory/memoryTraining";
import { demoIds, demoTraining } from "../../memory/demo";
import type { TrainingPorts } from "../../ports";
import { weekStartOf } from "../../model/week";

type Args = RunListViewProps & { ports: TrainingPorts };

const today = dateKeyOf(new Date());
const demo = createMemoryTrainingPorts(demoTraining);
const twelveWeeks = { from: addDays(weekStartOf(today), -77), to: today };

const never: TrainingPorts = { ...demo, logs: { ...demo.logs, subscribeLogs: () => () => undefined } };
const failing: TrainingPorts = {
  ...demo,
  logs: {
    ...demo.logs,
    subscribeLogs: (_a, _f, _t, _d, onError) => {
      queueMicrotask(() => onError?.(new Error("Offline")));
      return () => undefined;
    },
  },
};

const meta = {
  title: "Training/Views/RunList",
  component: RunListView,
  args: { ports: demo, athleteId: demoIds.athlete, ...twelveWeeks },
  argTypes: { ports: { control: false, table: { disable: true } }, onSelect: { control: false } },
  decorators: [
    (Story: () => ReactNode) => (
      <Box maw={390}>
        <Story />
      </Box>
    ),
  ],
  render: ({ ports, ...args }: Args) => (
    <TrainingStory ports={ports} uid={demoIds.coach} roles={["coach"]}>
      <RunListView {...args} />
    </TrainingStory>
  ),
};

export default meta;

/** The coach's read-only list of an athlete's runs: manual logs and the Garmin import, with match status. */
export const Default = {};

/** Each run is a button, so a page can open it. */
export const Selectable = {
  args: { onSelect: () => undefined },
};

export const Empty = {
  args: { from: "2020-01-06", to: "2020-01-12" },
};

export const Loading = {
  args: { ports: never },
};

export const ErrorState = {
  args: { ports: failing },
};
