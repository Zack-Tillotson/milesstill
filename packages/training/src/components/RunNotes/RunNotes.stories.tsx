import { Box } from "@mantine/core";
import type { ReactNode } from "react";
import { RunNotes } from "./RunNotes";

// Local story types: the training package has no Storybook dependency.
const save = async () => new Promise<void>((resolve) => setTimeout(resolve, 400));

export default {
  title: "Training/Components/RunNotes",
  component: RunNotes,
  args: { onSave: save },
  decorators: [(Story: () => ReactNode) => <Box maw={390}><Story /></Box>],
};

/** No notes yet, with the run already logged. */
export const Empty = { args: { notes: {} } };

/** The run has not been imported yet: the notes are kept and join the run when it arrives. */
export const BeforeTheImport = { args: { notes: {}, runPending: true } };

export const WithNotes = { args: { notes: { feeling: 6, comment: "Legs felt heavy for the first 3 km, then loosened up." } } };

export const FeelingOnly = { args: { notes: { feeling: 8 } } };

/** A coach's view: what the athlete wrote, and nothing to change. */
export const ReadOnlyForCoach = { args: { notes: { feeling: 4, comment: "Hills on tired legs." }, onSave: undefined } };
