import { describe, expect, it } from "vitest";
import { createElement } from "react";
import { DayNotesView } from "./DayNotesView";
import { renderForTest } from "../../memory/renderForTest";

describe("DayNotesView", () => {
  it("shows nothing on the first paint, before the notes have arrived", () => {
    const html = renderForTest(createElement(DayNotesView, { athleteId: "athlete-alex", date: "2027-01-04" }));
    expect(html).not.toContain("How it felt");
    expect(html).not.toContain("could not be loaded");
  });
});
