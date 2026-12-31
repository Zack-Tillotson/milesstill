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

const withEntry = (entry: object) => createMemoryTrainingPorts({ diary: [{ athleteId: demoIds.athlete, date: DATE, entry }] });

export default {
  title: "Training/Views/DayNotes",
  component: DayNotesView,
  args: { ports: withEntry({ feeling: 4, comment: "Left calf tight from the first kilometer. Eased off at 6 km." }), date: DATE },
  argTypes: { ports: { control: false, table: { disable: true } } },
  decorators: [(Story: () => ReactNode) => <Box maw={390}><Story /></Box>],
  render: ({ ports, date }: Args) => (
    <TrainingStory ports={ports} uid={demoIds.athlete}>
      <DayNotesView athleteId={demoIds.athlete} date={date as `${number}-${number}-${number}`} />
    </TrainingStory>
  ),
};

/** The day's entry, as the athlete wrote it: how the day felt, and what they wrote. Edit opens it in place. */
export const Default = {};

/** The athlete added photos. */
export const WithPhotos = { args: { ports: withEntry({ feeling: 4, comment: "Calf, day three.", attachments: sampleAttachments(2) }) } };

/** Nothing written for the day yet, so the section offers to add an entry. */
export const NoNotes = { args: { ports: createMemoryTrainingPorts({}) } };
