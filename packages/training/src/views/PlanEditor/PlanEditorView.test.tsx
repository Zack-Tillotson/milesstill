import { describe, expect, it } from "vitest";
import { createElement } from "react";
import { renderForTest } from "../../memory/renderForTest";
import { PlanEditorView } from "./PlanEditorView";

describe("PlanEditorView", () => {
  it("shows the loading state while the owner's plan is read", () => {
    const html = renderForTest(createElement(PlanEditorView));
    expect(html).toContain("Loading your plan");
  });
});
