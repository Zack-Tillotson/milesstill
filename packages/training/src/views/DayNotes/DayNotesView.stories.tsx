import type { ReactNode } from "react";
import { Box } from "@mantine/core";
import { sampleAttachments } from "@milesstill/media";
import { DayNotesView } from "./DayNotesView";
import { TrainingStory } from "../../memory/StoryProviders";
import { createMemoryTrainingPorts } from "../../memory/memoryTraining";
import { demoIds } from "../../memory/demo";
import type { TrainingPorts } from "../../ports";

const DATE = "2027-01-04";
type Args = { ports: TrainingPorts; date: string };

const withNotes = (notes: object) => createMemoryTrainingPorts({ notes: [{ athleteId: demoIds.athlete, date: DATE, notes }] });

export default {
  title: "Training/Views/DayNotes",
  component: DayNotesView,
  args: { ports: withNotes({ feeling: 4, comment: "Left calf tight from the first kilometre. Eased off at 6 km." }), date: DATE },
  argTypes: { ports: { control: false, table: { disable: true } } },
  decorators: [(Story: () => ReactNode) => <Box maw={390}><Story /></Box>],
  render: ({ ports, date }: Args) => (
    <TrainingStory ports={ports} uid={demoIds.coach} roles={["coach"]}>
      <DayNotesView athleteId={demoIds.athlete} date={date as `${number}-${number}-${number}`} />
    </TrainingStory>
  ),
};

/** What a coach reads: how the day felt, and what the athlete wrote. */
export const Default = {};

/** The athlete added photos. */
export const WithPhotos = { args: { ports: withNotes({ feeling: 4, comment: "Calf, day three.", attachments: sampleAttachments(2) }) } };

/** The athlete wrote nothing for the day, so nothing shows. */
export const NoNotes = { args: { ports: createMemoryTrainingPorts({}) } };
