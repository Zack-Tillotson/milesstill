import type { ReactNode } from "react";
import { Box } from "@mantine/core";
import { PlanEditorView } from "./PlanEditorView";
import { TrainingStory } from "../../memory/StoryProviders";
import { createMemoryTrainingPorts } from "../../memory/memoryTraining";
import { demoIds, demoTraining } from "../../memory/demo";
import { pressButton } from "../../memory/storyActions";
import type { TrainingPorts } from "../../ports";

type Args = { ports: TrainingPorts };

const fresh = () => createMemoryTrainingPorts(demoTraining);
const demo = fresh();

const meta = {
  title: "Training/Views/PlanEditor",
  component: PlanEditorView,
  args: { ports: demo },
  argTypes: { ports: { control: false, table: { disable: true } } },
  decorators: [
    (Story: () => ReactNode) => (
      <Box maw={760}>
        <Story />
      </Box>
    ),
  ],
  render: ({ ports }: Args) => (
    <TrainingStory ports={ports} uid={demoIds.athlete}>
      <PlanEditorView />
    </TrainingStory>
  ),
};

export default meta;

/** No plan yet: the dates are the six weeks from next Monday, and there are no workouts. */
export const NewPlan = {
  args: { ports: createMemoryTrainingPorts({ owner: demoIds.athlete }) },
};

/** Adding a workout opens the workout form on the day chosen. */
export const AddingWorkout = {
  args: { ports: createMemoryTrainingPorts({ owner: demoIds.athlete }) },
  play: async ({ canvasElement }: { canvasElement: HTMLElement }) => {
    await pressButton(canvasElement, "Add workout");
  },
};

/** The saved plan, with its workouts and the progress chart. */
export const Editing = {
  args: { ports: demo },
};

/** The save is in progress. The button shows it, and the status line says so. */
export const Saving = {
  args: {
    ports: { ...demo, planEdit: { save: () => new Promise(() => undefined) } },
  },
  play: async ({ canvasElement }: { canvasElement: HTMLElement }) => {
    await pressButton(canvasElement, "Save plan");
  },
};

/** The plan saved. The status line says so. */
export const Saved = {
  args: { ports: fresh() },
  play: async ({ canvasElement }: { canvasElement: HTMLElement }) => {
    await pressButton(canvasElement, "Save plan");
  },
};

/** The save failed. The message says so, and "Try again" saves once more. */
export const SaveError = {
  args: {
    ports: { ...demo, planEdit: { save: () => Promise.reject(new Error("Offline")) } },
  },
  play: async ({ canvasElement }: { canvasElement: HTMLElement }) => {
    await pressButton(canvasElement, "Save plan");
  },
};

/** The plan is loading. */
export const Loading = {
  args: {
    ports: { ...demo, plans: { ...demo.plans, getPlan: () => new Promise(() => undefined) } },
  },
};

/** The plan could not be read. */
export const ErrorState = {
  args: {
    ports: { ...demo, plans: { ...demo.plans, getPlan: () => Promise.reject(new Error("Offline")) } },
  },
};
