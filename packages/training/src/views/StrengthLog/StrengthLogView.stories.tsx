import type { ReactNode } from "react";
import { Box } from "@mantine/core";
import { dateKeyOf, type DateKey } from "@milesstill/shared";
import { StrengthLogView, type StrengthLogViewProps } from "./StrengthLogView";
import { TrainingStory } from "../../memory/StoryProviders";
import { createMemoryTrainingPorts } from "../../memory/memoryTraining";
import { demoTraining } from "../../memory/demo";
import type { TrainingPorts } from "../../ports";

type Args = StrengthLogViewProps & { ports: TrainingPorts };

const today: DateKey = dateKeyOf(new Date());
const demo = createMemoryTrainingPorts(demoTraining);

const meta = {
  title: "Training/Views/StrengthLog",
  component: StrengthLogView,
  args: { ports: demo, backHref: "/app/", date: today },
  argTypes: { ports: { control: false, table: { disable: true } } },
  decorators: [
    (Story: () => ReactNode) => (
      <Box maw={480}>
        <Story />
      </Box>
    ),
  ],
  render: ({ ports, ...args }: Args) => (
    <TrainingStory ports={ports}>
      <StrengthLogView {...args} />
    </TrainingStory>
  ),
};

export default meta;

/** Logging a new session by hand: a time is needed, everything else is optional. */
export const NewSession = {};

/** Editing a session the athlete logged by hand, with the remove button. */
export const EditSession = {
  args: { date: demoTraining.strength.find((s) => s.source === "manual")?.date ?? today, sessionId: demoTraining.strength.find((s) => s.source === "manual")?.id },
};

/** A session from Garmin: it is changed in Garmin, so the form says so instead. */
export const GarminSession = {
  args: { date: demoTraining.strength.find((s) => s.source === "garmin")?.date ?? today, sessionId: demoTraining.strength.find((s) => s.source === "garmin")?.id },
};

