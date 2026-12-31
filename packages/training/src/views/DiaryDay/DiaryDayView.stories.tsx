import type { ReactNode } from "react";
import { Box, Text } from "@mantine/core";
import { sampleAttachments } from "@milesstill/media";
import { addDays, dateKeyOf } from "@milesstill/shared";
import { DiaryDayView } from "./DiaryDayView";
import { TrainingStory } from "../../memory/StoryProviders";
import { createMemoryTrainingPorts } from "../../memory/memoryTraining";
import { demoIds } from "../../memory/demo";
import type { TrainingPorts } from "../../ports";

const today = dateKeyOf(new Date());
const day = (back: number) => addDays(today, -back);
type Args = { ports: TrainingPorts; initialDate?: string };

const diary = createMemoryTrainingPorts({
  diary: [
    { athleteId: demoIds.athlete, date: today, entry: { feeling: 6, comment: "Easy day. Legs came back after the long run." } },
    {
      athleteId: demoIds.athlete,
      date: day(2),
      entry: { feeling: 4, comment: "Left calf tight from the first kilometer. Eased off at 6 km.", attachments: sampleAttachments(2, demoIds.athlete) },
    },
  ],
});

// The app puts the injuries panel here. The story shows where it sits, with a stand-in for it.
const injuries = (
  <Text c="dimmed" size="sm">
    The injuries panel sits here.
  </Text>
);

export default {
  title: "Training/Views/DiaryDay",
  component: DiaryDayView,
  args: { ports: diary },
  argTypes: { ports: { control: false, table: { disable: true } } },
  decorators: [(Story: () => ReactNode) => <Box maw={390}><Story /></Box>],
  render: ({ ports, initialDate }: Args) => (
    <TrainingStory ports={ports} uid={demoIds.athlete}>
      <DiaryDayView initialDate={initialDate as `${number}-${number}-${number}` | undefined} injuries={injuries} />
    </TrainingStory>
  ),
};

/** Today, with an entry: how it felt and what was written. */
export const Default = {};

/** A past day with an entry and photos. */
export const PastDay = { args: { initialDate: day(2) } };

/** Nothing written for the day yet. */
export const FirstTime = { args: { ports: createMemoryTrainingPorts({}) } };
