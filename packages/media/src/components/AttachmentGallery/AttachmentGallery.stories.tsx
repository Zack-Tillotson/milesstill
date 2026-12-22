import { Box } from "@mantine/core";
import { AttachmentGallery } from "./AttachmentGallery";
import { MediaStory } from "../../memory/StoryProviders";
import { createMemoryMediaPorts } from "../../memory/createMemoryMediaPorts";
import { sampleAttachments } from "../../memory/samples";

const render = ({ port, count }: { port?: ReturnType<typeof createMemoryMediaPorts>; count: number }) => (
  <MediaStory port={port}>
    <Box maw={390}>
      <AttachmentGallery athleteId="athlete-alex" attachments={sampleAttachments(count)} />
    </Box>
  </MediaStory>
);

export default {
  title: "Media/Components/AttachmentGallery",
  component: AttachmentGallery,
};

/** One photo on a note. Press it to see it larger. */
export const OnePhoto = { render: () => render({ count: 1 }) };

/** Four photos, the most one item can hold. A larger view has Previous and Next. */
export const FourPhotos = { render: () => render({ count: 4 }) };

/** The links have not come back yet. */
export const Loading = { render: () => render({ port: createMemoryMediaPorts({ urls: "never" }), count: 3 }) };

/** The links could not be fetched. The reader can try again. */
export const LinksFailed = { render: () => render({ port: createMemoryMediaPorts({ urls: "fail" }), count: 3 }) };
