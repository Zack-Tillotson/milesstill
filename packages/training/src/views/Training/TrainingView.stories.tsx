import type { ReactNode } from "react";
import { Box } from "@mantine/core";
import { addDays, dateKeyOf } from "@milesstill/shared";
import { TrainingView, type TrainingViewProps } from "./TrainingView";
import { TrainingStory } from "../../memory/StoryProviders";
import { createMemoryTrainingPorts, type TrainingSeed } from "../../memory/memoryTraining";
import { demoIds, demoTraining } from "../../memory/demo";
import { weekStartOf } from "../../model/week";
import type { TrainingPorts } from "../../ports";

type Args = TrainingViewProps & { ports: TrainingPorts };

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

// Only the strength read fails, as when the database rules that allow it are not deployed yet. The runs still show.
const strengthUnavailable: TrainingPorts = {
  ...demo,
  strength: {
    ...demo.strength,
    subscribe: (_athlete, _from, _to, _onData, onError) => {
      queueMicrotask(() => onError?.(new Error("permission_denied")));
      return () => undefined;
    },
  },
};

const emptySeed: TrainingSeed = {};

const meta = {
  title: "Training/Views/Training",
  component: TrainingView,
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
      <TrainingView {...args} />
    </TrainingStory>
  ),
};

export default meta;

/** This week's workouts as a list, then progress. Today's run has a link to log it. */
export const Default = {};

/** Last week: a planned run that was never logged shows as missed. */
export const MissedRun = {
  args: { initialDate: addDays(thisWeek, -4) },
};

/** A coach's read-only view of an athlete's training: no links to log or edit. */
export const ReadOnlyForCoach = {
  args: { athleteId: demoIds.athlete, readOnly: true },
  render: ({ ports, ...args }: Args) => (
    <TrainingStory ports={ports} uid={demoIds.coach} roles={["coach"]}>
      <TrainingView {...args} />
    </TrainingStory>
  ),
};

/** No plan is assigned and nothing is logged. */
export const NoPlan = {
  args: { ports: createMemoryTrainingPorts(emptySeed) },
};

export const Loading = {
  args: { ports: never },
};

export const ErrorState = {
  args: { ports: failing },
};

/** Strength sessions cannot be read. The week and the progress still show the runs, and no error is shown (D-123). */
export const StrengthUnavailable = {
  args: { ports: strengthUnavailable },
};
