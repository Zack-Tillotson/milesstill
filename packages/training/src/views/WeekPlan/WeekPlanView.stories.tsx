import type { ReactNode } from "react";
import { Box } from "@mantine/core";
import { addDays, dateKeyOf } from "@milesstill/shared";
import { WeekPlanView, type WeekPlanViewProps } from "./WeekPlanView";
import { TrainingStory } from "../../memory/StoryProviders";
import { createMemoryTrainingPorts, type TrainingSeed } from "../../memory/memoryTraining";
import { demoIds, demoTraining } from "../../memory/demo";
import { weekStartOf } from "../../model/week";
import type { TrainingPorts } from "../../ports";

type Args = WeekPlanViewProps & { ports: TrainingPorts };

const today = dateKeyOf(new Date());
const thisWeek = weekStartOf(today);
const demo = createMemoryTrainingPorts(demoTraining);
const logHref = (workoutId: string) => `/app/log/?w=${encodeURIComponent(workoutId)}`;
const editLogHref = (ref: string) => `/app/log/?l=${encodeURIComponent(ref)}`;

// A port whose subscriptions never send a value, so the view stays in its loading state.
const never: TrainingPorts = {
  ...demo,
  plans: { ...demo.plans, subscribeWorkouts: () => () => undefined },
  logs: { ...demo.logs, subscribeLogs: () => () => undefined },
};

// A port whose live subscriptions fail straight away.
const failing: TrainingPorts = {
  ...demo,
  plans: {
    ...demo.plans,
    subscribeWorkouts: (_athlete, _from, _to, _onData, onError) => {
      queueMicrotask(() => onError?.(new Error("The connection was lost.")));
      return () => undefined;
    },
  },
  logs: {
    ...demo.logs,
    subscribeLogs: (_athlete, _from, _to, _onData, onError) => {
      queueMicrotask(() => onError?.(new Error("The connection was lost.")));
      return () => undefined;
    },
  },
};

const emptySeed: TrainingSeed = {};

const meta = {
  title: "Training/Views/WeekPlan",
  component: WeekPlanView,
  args: { ports: demo, logHref, editLogHref },
  argTypes: { ports: { control: false, table: { disable: true } } },
  decorators: [
    (Story: () => ReactNode) => (
      <Box maw={390}>
        <Story />
      </Box>
    ),
  ],
  render: ({ ports, ...args }: Args) => (
    <TrainingStory ports={ports}>
      <WeekPlanView {...args} />
    </TrainingStory>
  ),
};

export default meta;

/** Today is a planned run, not yet logged, with a link to log it. */
export const Default = {};

/** A rest day: Monday of this week has no run planned. */
export const RestDay = {
  args: { initialDate: thisWeek },
};

/** A run from last week that was planned and never logged. */
export const MissedRun = {
  args: { initialDate: addDays(thisWeek, -4) },
};

/** A run that has been logged: the planned run shows the log, not a link to log it. */
export const Logged = {
  args: { initialDate: addDays(thisWeek, 1) },
};

/** A coach's read-only view of an athlete's week: no links to log or edit. */
export const ReadOnlyForCoach = {
  args: { athleteId: demoIds.athlete, readOnly: true, initialDate: addDays(thisWeek, 1) },
  render: ({ ports, ...args }: Args) => (
    <TrainingStory ports={ports} uid={demoIds.coach} roles={["coach"]}>
      <WeekPlanView {...args} />
    </TrainingStory>
  ),
};

/** No plan is assigned and nothing is logged this week. */
export const NoPlan = {
  args: { ports: createMemoryTrainingPorts(emptySeed) },
};

export const Loading = {
  args: { ports: never },
};

export const ErrorState = {
  args: { ports: failing },
};
