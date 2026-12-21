import type { ReactNode } from "react";
import { Box } from "@mantine/core";
import { PlanEditorView, type PlanEditorViewProps } from "./PlanEditorView";
import { TrainingStory } from "../../memory/StoryProviders";
import { createMemoryTrainingPorts } from "../../memory/memoryTraining";
import { demoIds, demoTraining } from "../../memory/demo";
import { pressButton } from "../../memory/storyActions";
import type { RosterAthlete } from "../../model/planList";
import type { TrainingPorts } from "../../ports";
import { invalidDraftFor } from "./storyDrafts";

type Args = PlanEditorViewProps & { ports: TrainingPorts };

/** The demo's autumn draft, for Jo Park. Its id is set in `memory/demo.ts`. */
const DRAFT_ID = "draft-autumn-10k";
const roster: RosterAthlete[] = [
  { athleteId: demoIds.athlete, displayName: "Alex Chen" },
  { athleteId: demoIds.secondAthlete, displayName: "Jo Park" },
];
const listHref = "/app/coach/plans/";
const fresh = () => createMemoryTrainingPorts(demoTraining);
const demo = fresh();

const demoDraft = demoTraining.drafts[0];

// A draft with a blank name and a workout outside its dates, to show the field messages.
const invalidDraft = invalidDraftFor(demoDraft);

const meta = {
  title: "Training/Views/PlanEditor",
  component: PlanEditorView,
  args: { ports: demo, athletes: roster, listHref },
  argTypes: { ports: { control: false, table: { disable: true } } },
  decorators: [
    (Story: () => ReactNode) => (
      <Box maw={760}>
        <Story />
      </Box>
    ),
  ],
  render: ({ ports, ...args }: Args) => (
    <TrainingStory ports={ports} uid={demoIds.coach} roles={["coach"]}>
      <PlanEditorView {...args} />
    </TrainingStory>
  ),
};

export default meta;

/** A new plan: no workouts yet, the dates are the six weeks from next Monday. */
export const NewPlan = {};

/** A new plan with no athletes on the roster: the athlete field explains that one is needed. */
export const NewPlanNoAthletes = {
  args: { athletes: [] },
};

/** Adding a workout opens the workout form on the day chosen. */
export const AddingWorkout = {
  play: async ({ canvasElement }: { canvasElement: HTMLElement }) => {
    await pressButton(canvasElement, "Add workout");
  },
};

/** An existing draft, with its workouts and the athlete preview. */
export const Editing = {
  args: { planId: DRAFT_ID },
};

/** Saving with a blank name and a workout outside the plan shows the messages by the fields. */
export const ValidationErrors = {
  args: { planId: "draft-invalid", ports: createMemoryTrainingPorts({ coachId: demoIds.coach, drafts: [invalidDraft] }) },
  play: async ({ canvasElement }: { canvasElement: HTMLElement }) => {
    await pressButton(canvasElement, "Save plan");
  },
};

/** The save is in progress. The button shows it, and the status line says so. */
export const Saving = {
  args: {
    planId: DRAFT_ID,
    ports: { ...demo, authoring: { ...demo.authoring, saveDraft: () => new Promise(() => undefined) } },
  },
  play: async ({ canvasElement }: { canvasElement: HTMLElement }) => {
    await pressButton(canvasElement, "Save plan");
  },
};

/** The draft saved. The status line says so, and that assigning is on the plans list. */
export const Saved = {
  args: { planId: DRAFT_ID, ports: fresh() },
  play: async ({ canvasElement }: { canvasElement: HTMLElement }) => {
    await pressButton(canvasElement, "Save plan");
  },
};

/** The save failed. The message says so, and "Try again" saves once more. */
export const SaveError = {
  args: {
    planId: DRAFT_ID,
    ports: { ...demo, authoring: { ...demo.authoring, saveDraft: () => Promise.reject(new Error("Offline")) } },
  },
  play: async ({ canvasElement }: { canvasElement: HTMLElement }) => {
    await pressButton(canvasElement, "Save plan");
  },
};

/** The plan could not be found, for example because it was deleted. */
export const NotFound = {
  args: { planId: "plan-that-does-not-exist" },
};

/** The draft is loading. */
export const Loading = {
  args: {
    planId: DRAFT_ID,
    ports: { ...demo, authoring: { ...demo.authoring, getDraft: () => new Promise(() => undefined) } },
  },
};

export const ErrorState = {
  args: {
    planId: DRAFT_ID,
    ports: { ...demo, authoring: { ...demo.authoring, getDraft: () => Promise.reject(new Error("Offline")) } },
  },
};
