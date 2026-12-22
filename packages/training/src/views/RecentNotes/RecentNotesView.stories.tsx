import type { ReactNode } from "react";
import { Box } from "@mantine/core";
import { sampleAttachments } from "@milesstill/media";
import { addDays, dateKeyOf } from "@milesstill/shared";
import { RecentNotesView } from "./RecentNotesView";
import { TrainingStory } from "../../memory/StoryProviders";
import { createMemoryTrainingPorts } from "../../memory/memoryTraining";
import { demoIds } from "../../memory/demo";
import type { DayNotes } from "../../model/notes";
import type { TrainingPorts } from "../../ports";

const today = dateKeyOf(new Date());
type Args = { ports: TrainingPorts };

const notes: { athleteId: string; date: string; notes: DayNotes }[] = [
  { athleteId: demoIds.athlete, date: addDays(today, -1), notes: { feeling: 6, comment: "Easy day. Legs came back after the long run." } },
  { athleteId: demoIds.athlete, date: addDays(today, -3), notes: { feeling: 4, comment: "Left calf tight from the first kilometer.", attachments: sampleAttachments(2, demoIds.athlete) } },
  { athleteId: demoIds.athlete, date: addDays(today, -9), notes: { comment: "Sleeping badly this week. Work is heavy." } },
];

export default {
  title: "Training/Views/RecentNotes",
  component: RecentNotesView,
  args: { ports: createMemoryTrainingPorts({ notes }) },
  argTypes: { ports: { control: false, table: { disable: true } } },
  decorators: [(Story: () => ReactNode) => <Box maw={390}><Story /></Box>],
  render: ({ ports }: Args) => (
    <TrainingStory ports={ports} uid={demoIds.coach} roles={["coach"]}>
      <RecentNotesView athleteId={demoIds.athlete} />
    </TrainingStory>
  ),
};

/** A coach reads the athlete's notes, newest first, including days with no run. */
export const Default = {};

/** The athlete has written nothing in the last four weeks. */
export const NoNotes = { args: { ports: createMemoryTrainingPorts({}) } };
