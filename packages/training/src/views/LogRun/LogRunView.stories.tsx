import type { ReactNode } from "react";
import { Box } from "@mantine/core";
import { dateKeyOf } from "@milesstill/shared";
import { LogRunView, type LogRunViewProps } from "./LogRunView";
import { TrainingStory } from "../../memory/StoryProviders";
import { createMemoryTrainingPorts } from "../../memory/memoryTraining";
import { demoIds, demoTraining } from "../../memory/demo";
import type { TrainingPorts } from "../../ports";

type Args = LogRunViewProps & { ports: TrainingPorts };

const today = dateKeyOf(new Date());
const demo = createMemoryTrainingPorts(demoTraining);
const todaysRun = demoTraining.workouts.find((w) => w.date === today && w.type !== "rest");

// The workout lookup never answers, so the view stays in its loading state.
const never: TrainingPorts = {
  ...demo,
  plans: { ...demo.plans, getWorkout: () => new Promise(() => undefined) },
};

const failing: TrainingPorts = {
  ...demo,
  plans: { ...demo.plans, getWorkout: async () => Promise.reject(new Error("The connection was lost.")) },
};

const meta = {
  title: "Training/Views/LogRun",
  component: LogRunView,
  args: { ports: demo, backHref: "/app/", onSaved: () => undefined },
  argTypes: { ports: { control: false, table: { disable: true } }, onSaved: { control: false } },
  decorators: [
    (Story: () => ReactNode) => (
      <Box maw={390}>
        <Story />
      </Box>
    ),
  ],
  render: ({ ports, ...args }: Args) => (
    <TrainingStory ports={ports} uid={demoIds.athlete}>
      <LogRunView {...args} />
    </TrainingStory>
  ),
};

export default meta;

/** A new run, dated today, with nothing filled in. */
export const Default = {};

/** Opened from a planned run: the form starts from its distance, time and zone, and the run is linked to it. */
export const FromPlannedRun = {
  args: { workoutId: todaysRun?.id },
};

/** The planned run id is not in the plan any more. The run can still be logged on its own. */
export const PlannedRunNotFound = {
  args: { workoutId: "missing-workout" },
};

export const Loading = {
  args: { ports: never, workoutId: todaysRun?.id },
};

export const ErrorState = {
  args: { ports: failing, workoutId: todaysRun?.id },
};
