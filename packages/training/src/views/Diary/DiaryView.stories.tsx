import type { ReactNode } from "react";
import { Box } from "@mantine/core";
import { sampleAttachments } from "@milesstill/media";
import { addDays, dateKeyOf } from "@milesstill/shared";
import { DiaryView } from "./DiaryView";
import { TrainingStory } from "../../memory/StoryProviders";
import { createMemoryTrainingPorts } from "../../memory/memoryTraining";
import { demoIds } from "../../memory/demo";
import type { DayNotes } from "../../model/notes";
import type { TrainingPorts } from "../../ports";

const today = dateKeyOf(new Date());
type Args = { ports: TrainingPorts };

const entries: { athleteId: string; date: string; entry: DayNotes }[] = [
  { athleteId: demoIds.athlete, date: addDays(today, -1), entry: { feeling: 6, comment: "Easy day. Legs came back after the long run." } },
  { athleteId: demoIds.athlete, date: addDays(today, -3), entry: { feeling: 4, comment: "Left calf tight from the first kilometer.", attachments: sampleAttachments(2, demoIds.athlete) } },
  { athleteId: demoIds.athlete, date: addDays(today, -9), entry: { comment: "Sleeping badly this week. Work is heavy." } },
];

export default {
  title: "Training/Views/Diary",
  component: DiaryView,
  args: { ports: createMemoryTrainingPorts({ diary: entries }) },
  argTypes: { ports: { control: false, table: { disable: true } } },
  decorators: [(Story: () => ReactNode) => <Box maw={390}><Story /></Box>],
  render: ({ ports }: Args) => (
    <TrainingStory ports={ports} uid={demoIds.athlete}>
      <DiaryView onOpenDay={() => undefined} />
    </TrainingStory>
  ),
};

/** The entries, newest first, with how each day felt, the start of what was written and the photos. Today has none yet. */
export const Default = {};

/** Today has an entry, so the button opens it rather than writing a new one. */
export const TodayWritten = { args: { ports: createMemoryTrainingPorts({ diary: [...entries, { athleteId: demoIds.athlete, date: today, entry: { feeling: 7, comment: "Felt strong on the hills." } }] }) } };

/** Nothing written yet. */
export const NoEntries = { args: { ports: createMemoryTrainingPorts({}) } };
