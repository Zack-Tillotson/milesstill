import { describe, expect, it } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { MilesStillProvider } from "@milesstill/core";
import { AttachmentGallery } from "./AttachmentGallery";
import { MediaStory } from "../../memory/StoryProviders";
import { sampleAttachments } from "../../memory/samples";

const render = (count: number) =>
  renderToStaticMarkup(
    createElement(MilesStillProvider, {
      children: createElement(MediaStory, {
        children: createElement(AttachmentGallery, { athleteId: "athlete-alex", attachments: sampleAttachments(count) }),
      }),
    }),
  );

describe("AttachmentGallery", () => {
  it("shows nothing when there are no photos", () => {
    expect(render(0)).not.toContain('role="list"');
  });

  it("is a list of the photos, with a count for a screen reader, and a placeholder until the links arrive", () => {
    const html = render(3);
    expect(html).toContain('role="list"');
    expect(html).toContain('aria-label="3 photos"');
    expect(html.match(/role="listitem"/g)).toHaveLength(3);
    // On the server the links have not been fetched, so each place shows a loading placeholder, not a broken image.
    expect(html).not.toContain("<img");
    expect(html).toContain("Loading photo");
  });

  it("says '1 photo' for one", () => {
    expect(render(1)).toContain('aria-label="1 photo"');
  });
});
