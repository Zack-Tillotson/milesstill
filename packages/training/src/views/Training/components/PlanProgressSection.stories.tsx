import type { ReactNode } from "react";
import { Box } from "@mantine/core";
import { PlanProgressSection } from "./PlanProgressSection";
import { TrainingStory } from "../../../memory/StoryProviders";
import { createMemoryTrainingPorts } from "../../../memory/memoryTraining";
import { LONG_PLAN_POSITIONS, longPlanSeed, type PlanPosition } from "../../../memory/longPlan";
import { demoIds } from "../../../memory/demo";
import type { Plan } from "../../../model/records";
import type { TrainingPorts } from "../../../ports";

type Args = {
  ports: TrainingPorts;
  plan: Plan | null;
  athleteId: string;
  logHref?: (workoutId: string) => string;
  editLogHref?: (logRef: string) => string;
};

const logHref = (workoutId: string) => `/app/log/?w=${encodeURIComponent(workoutId)}`;
const editLogHref = (ref: string) => `/app/log/?l=${encodeURIComponent(ref)}`;

/** The ports and the plan for a 26-week plan, with today at a given point in it. */
function atPosition(position: PlanPosition): Pick<Args, "ports" | "plan"> {
  const seed = longPlanSeed(position);
  return { ports: createMemoryTrainingPorts(seed), plan: seed.plans?.[0] ?? null };
}

const meta = {
  title: "Training/Views/Plan progress",
  component: PlanProgressSection,
  args: { ...atPosition(LONG_PLAN_POSITIONS.justStarted), athleteId: demoIds.athlete, logHref, editLogHref },
  argTypes: {
    ports: { control: false, table: { disable: true } },
    plan: { control: false, table: { disable: true } },
  },
  decorators: [
    (Story: () => ReactNode) => (
      <Box maw={390}>
        <Story />
      </Box>
    ),
  ],
  render: ({ ports, plan, ...args }: Args) => (
    <TrainingStory ports={ports} uid={demoIds.athlete}>
      <PlanProgressSection {...args} plan={plan} />
    </TrainingStory>
  ),
};

export default meta;

/** A 26-week plan three days in: one run logged, most of the first week still to come, and no progress to speak of. */
export const JustStarted = {};

/** A 26-week plan at week 13: a run of logged weeks with missed runs and cross-training, and the graph half filled. */
export const MidPlan = {
  args: atPosition(LONG_PLAN_POSITIONS.middle),
};

/** A 26-week plan at week 24: the long runs at their peak, the taper ahead, and the graph nearly full. */
export const NearEnd = {
  args: atPosition(LONG_PLAN_POSITIONS.nearEnd),
};
