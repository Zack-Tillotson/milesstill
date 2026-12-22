import { useState } from "react";
import { Box } from "@mantine/core";
import { AttachmentPicker } from "./AttachmentPicker";
import { MediaStory } from "../../memory/StoryProviders";
import { sampleAttachments } from "../../memory/samples";
import type { Attachment } from "../../model/attachment";

function Picker({ initial }: { initial: Attachment[] }) {
  const [value, setValue] = useState<Attachment[]>(initial);
  return (
    <MediaStory>
      <Box maw={390}>
        <AttachmentPicker athleteId="athlete-alex" value={value} onChange={setValue} />
      </Box>
    </MediaStory>
  );
}

export default {
  title: "Media/Components/AttachmentPicker",
  component: AttachmentPicker,
};

/** No photos yet. Pick one or more: each is resized and sent as it is chosen. */
export const Empty = { render: () => <Picker initial={[]} /> };

/** Two photos already on the note, shown from their saved links. */
export const WithPhotos = { render: () => <Picker initial={sampleAttachments(2)} /> };

/** Four photos is the limit, so Add photos is off until one is taken away. */
export const AtTheLimit = { render: () => <Picker initial={sampleAttachments(4)} /> };
