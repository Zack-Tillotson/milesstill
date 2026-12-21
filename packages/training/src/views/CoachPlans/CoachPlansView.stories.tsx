import type { ReactNode } from "react";
import { Box } from "@mantine/core";
import { CoachPlansView, type CoachPlansViewProps } from "./CoachPlansView";
import { TrainingStory } from "../../memory/StoryProviders";
import { createMemoryTrainingPorts } from "../../memory/memoryTraining";
import { demoIds, demoTraining } from "../../memory/demo";
import { pressButton } from "../../memory/storyActions";
import type { RosterAthlete } from "../../model/planList";
import type { TrainingPorts } from "../../ports";

type Args = CoachPlansViewProps & { ports: TrainingPorts };

// The coach's roster. The app passes it in from the coaching roster; the stories pass the demo athletes.
const roster: RosterAthlete[] = [
  { athleteId: demoIds.athlete, displayName: "Alex Chen" },
  { athleteId: demoIds.secondAthlete, displayName: "Jo Park" },
];
const editHref = (planId: string) => `/app/coach/plans/?p=${encodeURIComponent(planId)}`;
const newHref = "/app/coach/plans/?p=new";

// Each story gets its own ports, because assigning changes the in-memory data.
const fresh = () => createMemoryTrainingPorts(demoTraining);
const demo = fresh();

// Ports whose reads never answer, so the view stays in its loading state.
const never: TrainingPorts = {
  ...demo,
  authoring: { ...demo.authoring, listDrafts: () => new Promise(() => undefined) },
};

// Ports whose reads fail.
const failing: TrainingPorts = {
  ...demo,
  authoring: { ...demo.authoring, listDrafts: () => Promise.reject(new Error("The connection was lost.")) },
};

// An assignment that never finishes, so the row stays in its assigning state.
const assignPending: TrainingPorts = {
  ...fresh(),
  authoring: { ...fresh().authoring, assign: () => new Promise(() => undefined) },
};

const meta = {
  title: "Training/Views/CoachPlans",
  component: CoachPlansView,
  args: { ports: demo, athletes: roster, editHref, newHref },
  argTypes: { ports: { control: false, table: { disable: true } }, editHref: { control: false } },
  decorators: [
    (Story: () => ReactNode) => (
      <Box maw={760}>
        <Story />
      </Box>
    ),
  ],
  render: ({ ports, ...args }: Args) => (
    <TrainingStory ports={ports} uid={demoIds.coach} roles={["coach"]}>
      <CoachPlansView {...args} />
    </TrainingStory>
  ),
};

export default meta;

/** Drafts and assigned plans. Alex has a plan running; Jo has a draft not yet assigned. */
export const Default = {};

/** The coach has no drafts and no assigned plans: the empty state explains what a plan is. */
export const Empty = {
  args: { ports: createMemoryTrainingPorts({ coachId: demoIds.coach }) },
};

/** The coach has no athletes yet, so drafts can be written but not assigned. */
export const NoAthletes = {
  args: { athletes: [] },
};

/** Two presses assign Jo's draft. The assignment never finishes here, so the row shows it is in progress. */
export const Assigning = {
  args: { ports: assignPending },
  play: async ({ canvasElement }: { canvasElement: HTMLElement }) => {
    await pressButton(canvasElement, "Assign plan");
    await pressButton(canvasElement, "Yes, assign to Jo Park");
  },
};

/** After an assignment, the plan shows under the athlete, and a line confirms it. */
export const Assigned = {
  args: { ports: fresh() },
  play: async ({ canvasElement }: { canvasElement: HTMLElement }) => {
    await pressButton(canvasElement, "Assign plan");
    await pressButton(canvasElement, "Yes, assign to Jo Park");
  },
};

/** Opening the list fetches the coach's plans. */
export const Loading = {
  args: { ports: never },
};

export const ErrorState = {
  args: { ports: failing },
};
