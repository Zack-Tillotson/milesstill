import type { ReactNode } from "react";
import { Box } from "@mantine/core";
import { sampleAttachments } from "@milesstill/media";
import { addDays, dateKeyOf } from "@milesstill/shared";
import { DayCheckInView } from "./DayCheckInView";
import { TrainingStory } from "../../memory/StoryProviders";
import { createMemoryTrainingPorts } from "../../memory/memoryTraining";
import { demoIds } from "../../memory/demo";
import type { TrainingPorts } from "../../ports";

const today = dateKeyOf(new Date());
const day = (back: number) => addDays(today, -back);
type Args = { ports: TrainingPorts };

const recent = createMemoryTrainingPorts({
  notes: [
    { athleteId: demoIds.athlete, date: day(1), notes: { feeling: 6, comment: "Easy day. Legs came back after the long run." } },
    { athleteId: demoIds.athlete, date: day(2), notes: { feeling: 4, comment: "Left calf tight from the first kilometer. Eased off at 6 km.", attachments: sampleAttachments(2) } },
    { athleteId: demoIds.athlete, date: day(5), notes: { comment: "Work was heavy this week. Sleeping badly." } },
  ],
});

export default {
  title: "Training/Views/DayCheckIn",
  component: DayCheckInView,
  args: { ports: recent },
  argTypes: { ports: { control: false, table: { disable: true } } },
  decorators: [(Story: () => ReactNode) => <Box maw={390}><Story /></Box>],
  render: ({ ports }: Args) => (
    <TrainingStory ports={ports} uid={demoIds.athlete}>
      <DayCheckInView />
    </TrainingStory>
  ),
};

/** Today has no note yet. Recent days that have one are listed below, and open when pressed. */
export const Default = {};

/** Nothing written yet. */
export const FirstTime = { args: { ports: createMemoryTrainingPorts({}) } };
