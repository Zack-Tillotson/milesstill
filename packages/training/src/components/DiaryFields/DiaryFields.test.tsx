import { describe, expect, it } from "vitest";
import { createElement } from "react";
import { DiaryFields } from "./DiaryFields";
import { renderForTest } from "../../memory/renderForTest";
import { notesFormOf } from "../../model/notes";

const html = (props: Partial<React.ComponentProps<typeof DiaryFields>> = {}) =>
  renderForTest(createElement(DiaryFields, { athleteId: "ath", value: notesFormOf(undefined), onChange: () => undefined, ...props }));

describe("DiaryFields", () => {
  it("asks how the day felt, for the notes, and for photos, in that order", () => {
    const out = html();
    expect(out.indexOf("How did the day feel?")).toBeLessThan(out.indexOf("Notes"));
    expect(out.indexOf("Notes")).toBeLessThan(out.indexOf("Photos"));
  });

  it("offers to clear the feeling only once one is chosen", () => {
    expect(html()).not.toContain("Clear feeling");
    expect(html({ value: notesFormOf({ feeling: 4 }) })).toContain("Clear feeling");
  });

  it("shows the messages it is given, under the field they are about", () => {
    const out = html({ errors: { comment: "Keep the note short.", attachments: "That photo could not be added." } });
    expect(out).toContain("Keep the note short.");
    expect(out).toContain("That photo could not be added.");
  });
});
