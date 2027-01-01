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
    expect(out).toContain("6 · Above typical");
    expect(out).toContain("Legs felt heavy.");
    expect(out).toContain('aria-label="Edit how it felt"');
  });

  it("says the notes are kept when the run has not been imported yet", () => {
    expect(html({ notes: {}, onSave: save, runPending: true })).toContain("The run is not imported yet. Your notes are kept");
  });

  it("shows the photos on a note, with a way to edit them", () => {
    const notes = { attachments: sampleAttachments(2) };
    expect(html({ notes, onSave: save })).toContain('aria-label="2 photos"');
  });

  it("counts a note that is only photos as a note the athlete can edit", () => {
    const notes = { attachments: sampleAttachments(1) };
    expect(html({ notes, onSave: save })).toContain("How it felt");
    expect(html({ notes, onSave: save })).toContain('aria-label="Edit how it felt"');
  });

  it("can be named for what it is, for a day with no run", () => {
    const out = html({ notes: {}, onSave: save, title: "How you feel", emptyText: "Add how you feel." });
    expect(out).toContain("How you feel");
    expect(out).toContain('aria-label="Add how you feel"');
    expect(out).toContain("Add how you feel.");
  });
});
