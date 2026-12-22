import { describe, expect, it } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { MilesStillProvider } from "@milesstill/core";
import { AttachmentPicker } from "./AttachmentPicker";
import { MediaStory } from "../../memory/StoryProviders";
import { sampleAttachments } from "../../memory/samples";
import type { Attachment } from "../../model/attachment";

const render = (value: Attachment[], extra: { disabled?: boolean } = {}) =>
  renderToStaticMarkup(
    createElement(MilesStillProvider, {
      children: createElement(MediaStory, {
        children: createElement(AttachmentPicker, { athleteId: "athlete-alex", value, onChange: () => undefined, ...extra }),
      }),
    }),
  );

describe("AttachmentPicker", () => {
  it("offers Add photos, says how many there are, and takes photos from the library or the camera", () => {
    const html = render([]);
    expect(html).toContain("Add photos");
    expect(html).toContain("0 of 4");
    expect(html).toContain('accept="image/*"');
    expect(html).toContain("multiple");
    expect(html).toContain('role="group"');
  });

  it("has a remove button for each photo, named for the photo", () => {
    const html = render(sampleAttachments(2));
    expect(html).toContain('aria-label="Remove Photo 1 of 2"');
    expect(html).toContain('aria-label="Remove Photo 2 of 2"');
    expect(html).toContain("2 of 4");
  });

  it("turns Add photos off at the limit, and when disabled", () => {
    expect(render(sampleAttachments(4))).toMatch(/<button[^>]*disabled[^>]*>(?:(?!<\/button>).)*Add photos/s);
    expect(render([], { disabled: true })).toMatch(/<button[^>]*disabled[^>]*>(?:(?!<\/button>).)*Add photos/s);
  });
});
