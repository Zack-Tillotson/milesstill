import { describe, expect, it } from "vitest";
import { createElement } from "react";
import { RecentNotesView } from "./RecentNotesView";
import { renderForTest } from "../../memory/renderForTest";

describe("RecentNotesView", () => {
  it("shows the loading state on the first paint", () => {
    expect(renderForTest(createElement(RecentNotesView, { athleteId: "athlete-alex" }))).toContain("Loading notes");
  });
});
