import { useState, type ReactNode } from "react";
import { Box } from "@mantine/core";
import { DiaryFields } from "./DiaryFields";
import { TrainingStory } from "../../memory/StoryProviders";
import { createMemoryTrainingPorts } from "../../memory/memoryTraining";
import { demoIds } from "../../memory/demo";
import { notesFormOf, type NotesErrors, type NotesForm } from "../../model/notes";

type Args = { value: NotesForm; errors?: NotesErrors; disabled?: boolean };

const meta = {
  title: "Training/Components/DiaryFields",
  component: DiaryFields,
  args: { value: notesFormOf({ feeling: 6, comment: "Easy day. Legs came back after the long run." }) },
  argTypes: { value: { control: false, table: { disable: true } } },
  decorators: [
    (Story: () => ReactNode) => (
      <TrainingStory uid={demoIds.athlete} ports={createMemoryTrainingPorts({})}>
        <Box maw={390}>
          <Story />
        </Box>
      </TrainingStory>
    ),
  ],
  render: (args: Args) => <Controlled {...args} />,
};

export default meta;

// A stateful wrapper, so the story behaves as the check-in page does: the fields change as they are used.
function Controlled({ value, errors, disabled }: Args) {
  const [form, setForm] = useState<NotesForm>(value);
  return <DiaryFields athleteId={demoIds.athlete} value={form} onChange={setForm} errors={errors} disabled={disabled} />;
}

/** A day with a feeling and a note. */
export const Default = {};

/** A day nothing has been written for yet: the scale is open, and the notes are empty. */
export const Blank = { args: { value: notesFormOf(undefined) } };

/** A note that has reached the limit, and a photo that could not be added, with their messages. */
export const WithErrors = {
  args: {
    value: notesFormOf({ feeling: 3, comment: "Calf tight from the first kilometre." }),
    errors: { comment: "Keep the note to 2,000 characters.", attachments: "That photo could not be added. Try another." },
  },
};

/** Saving is under way: the fields are read only until it finishes. */
export const Disabled = { args: { disabled: true } };
