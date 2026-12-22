import { Box } from "@mantine/core";
import type { ReactNode } from "react";
import { MediaStory, sampleAttachments } from "@milesstill/media";
import { RunNotes } from "./RunNotes";

// Local story types: the training package has no Storybook dependency.
const save = async () => new Promise<void>((resolve) => setTimeout(resolve, 400));

export default {
  title: "Training/Components/RunNotes",
  component: RunNotes,
  args: { onSave: save, athleteId: "athlete-alex" },
  decorators: [
    (Story: () => ReactNode) => (
      <MediaStory>
        <Box maw={390}>
          <Story />
        </Box>
      </MediaStory>
    ),
  ],
};

/** No notes yet, with the run already logged. */
export const Empty = { args: { notes: {} } };

/** The run has not been imported yet: the notes are kept and join the run when it arrives. */
export const BeforeTheImport = { args: { notes: {}, runPending: true } };

export const WithNotes = { args: { notes: { feeling: 6, comment: "Legs felt heavy for the first 3 km, then loosened up." } } };

export const FeelingOnly = { args: { notes: { feeling: 8 } } };

/** A coach's view: what the athlete wrote, and nothing to change. */
export const ReadOnlyForCoach = { args: { notes: { feeling: 4, comment: "Hills on tired legs." }, onSave: undefined } };

/** A note with photos. The coach sees them too. */
export const WithPhotos = { args: { notes: { feeling: 5, comment: "Calf tight from the first kilometer.", attachments: sampleAttachments(2) } } };

/** Photos and nothing else: a note can be only a picture. */
export const PhotosOnly = { args: { notes: { attachments: sampleAttachments(1) } } };

/** A coach's view of a note with photos. */
export const PhotosForCoach = { args: { notes: { feeling: 5, attachments: sampleAttachments(3) }, onSave: undefined } };

/** On the Check-in page, for a day with no run. */
export const CheckInNote = { args: { notes: {}, title: "How you feel", emptyText: "Add how you feel, or a note for your coach." } };
