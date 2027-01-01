import { describe, expect, it } from "vitest";
import { createElement } from "react";
import { renderForTest } from "../../memory/renderForTest";
import { TrainingView } from "./TrainingView";

const view = () => renderForTest(createElement(TrainingView, { detailHref: (id: string) => `/app/workout/?w=${id}` }));

describe("TrainingView", () => {
  it("has one page with This week first, then the progress against the plan", () => {
    const html = view();
    const week = html.indexOf("This week");
    const progress = html.indexOf("Progress against the plan");
    expect(week).toBeGreaterThan(-1);
    expect(progress).toBeGreaterThan(week);
  });

  it("does not open with the plan's description, which lives on the Plan page", () => {
    const html = view();
    expect(html).not.toContain("You have no plan yet.");
    expect(html).not.toContain('id="progress-heading"');
  });

  it("shows the loading state for the week before the data arrives", () => {
    const html = view();
    expect(html).toContain("Loading your week");
    expect(html).toContain('aria-label="Previous week"');
  });
});
