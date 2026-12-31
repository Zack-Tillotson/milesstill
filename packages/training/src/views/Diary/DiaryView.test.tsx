import { describe, expect, it } from "vitest";
import { createElement } from "react";
import { DiaryView } from "./DiaryView";
import { renderForTest } from "../../memory/renderForTest";

describe("DiaryView", () => {
  it("shows the loading state on the first paint", () => {
    expect(renderForTest(createElement(DiaryView, { athleteId: "athlete-alex", onOpenDay: () => undefined }))).toContain("Loading your diary");
  });
});
