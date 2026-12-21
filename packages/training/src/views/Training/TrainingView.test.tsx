import { describe, expect, it } from "vitest";
import { createElement } from "react";
import { renderForTest } from "../../memory/renderForTest";
import { TrainingView } from "./TrainingView";

describe("TrainingView", () => {
  it("has one page with Progress at the top, then This week", () => {
    const html = renderForTest(createElement(TrainingView, { logHref: (id: string) => `/app/log/?w=${id}` }));
    const progress = html.indexOf("Progress");
    const week = html.indexOf("This week");
    expect(progress).toBeGreaterThan(-1);
    expect(week).toBeGreaterThan(progress);
  });

  it("shows the loading state for the week before the data arrives", () => {
    const html = renderForTest(createElement(TrainingView, { logHref: (id: string) => `/app/log/?w=${id}` }));
    expect(html).toContain("Loading your week");
    expect(html).toContain('aria-label="Previous week"');
  });
});
