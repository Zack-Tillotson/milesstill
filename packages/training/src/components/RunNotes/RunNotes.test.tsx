import { describe, expect, it } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { MilesStillProvider } from "@milesstill/core";
import { MediaStory, sampleAttachments } from "@milesstill/media";
import { RunNotes } from "./RunNotes";

type Props = Omit<Parameters<typeof RunNotes>[0], "athleteId">;

const html = (props: Props) =>
  renderToStaticMarkup(
    createElement(MilesStillProvider, {
      children: createElement(MediaStory, { children: createElement(RunNotes, { athleteId: "athlete-alex", ...props }) }),
    }),
  );

const save = async () => undefined;

describe("RunNotes", () => {
  it("offers to add notes when there are none, and says what they are for", () => {
    const out = html({ notes: {}, onSave: save });
    expect(out).toContain("How it felt");
    expect(out).toContain("Add how it felt and any comments.");
    expect(out).toContain('aria-label="Add how it felt"');
  });

  it("shows the saved feeling and comment, with a way to edit them", () => {
    const out = html({ notes: { feeling: 6, comment: "Legs felt heavy." }, onSave: save });
    expect(out).toContain("Felt");
    expect(out).toContain("Legs felt heavy.");
    expect(out).toContain('aria-label="Edit how it felt"');
  });

  it("says the notes are kept when the run has not been imported yet", () => {
    expect(html({ notes: {}, onSave: save, runPending: true })).toContain("The run is not imported yet. Your notes are kept");
  });

  it("shows a coach what the athlete wrote, with nothing to change", () => {
    const out = html({ notes: { feeling: 8, comment: "Hard day." } });
    expect(out).toContain("Hard day.");
    expect(out).not.toContain("Edit how it felt");
    expect(out).not.toContain("Save notes");
  });

  it("shows a coach nothing when the athlete wrote nothing", () => {
    expect(html({ notes: {} })).not.toContain("How it felt");
  });

  it("shows the photos on a note, to the athlete and to the coach", () => {
    const notes = { attachments: sampleAttachments(2) };
    expect(html({ notes, onSave: save })).toContain('aria-label="2 photos"');
    expect(html({ notes })).toContain('aria-label="2 photos"');
  });

  it("counts a note that is only photos as a note: the coach sees it, and the athlete can edit it", () => {
    const notes = { attachments: sampleAttachments(1) };
    expect(html({ notes })).toContain("How it felt");
    expect(html({ notes, onSave: save })).toContain('aria-label="Edit how it felt"');
  });

  it("can be named for what it is, for a day with no run", () => {
    const out = html({ notes: {}, onSave: save, title: "How you feel", emptyText: "Add how you feel." });
    expect(out).toContain("How you feel");
    expect(out).toContain('aria-label="Add how you feel"');
    expect(out).toContain("Add how you feel.");
  });
});
