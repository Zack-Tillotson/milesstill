import { describe, expect, it } from "vitest";
import { createElement } from "react";
import { renderForTest } from "../../memory/renderForTest";
import { PlanEditorView } from "./PlanEditorView";

const athletes = [{ athleteId: "athlete-jo", displayName: "Jo Park" }];

describe("PlanEditorView", () => {
  it("renders a new plan's details and weeks straight away", () => {
    const html = renderForTest(createElement(PlanEditorView, { athletes, listHref: "/app/coach/plans/" }));
    expect(html).toContain("New plan");
    expect(html).toContain("Plan details");
    expect(html).toContain("Start date");
    expect(html).toContain("Save plan");
    expect(html).toContain("Preview for the athlete");
  });

  it("shows the loading state for a draft that is still being read", () => {
    const html = renderForTest(createElement(PlanEditorView, { planId: "plan-1", athletes, listHref: "/app/coach/plans/" }));
    expect(html).toContain("Loading the plan");
  });
});
