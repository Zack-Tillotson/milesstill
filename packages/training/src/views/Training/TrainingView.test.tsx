import { describe, expect, it } from "vitest";
import { createElement } from "react";
import { renderForTest } from "../../memory/renderForTest";
import { TrainingView } from "./TrainingView";

describe("TrainingView", () => {
  it("has one page with the two sections, This week first and Progress after it", () => {
    const html = renderForTest(createElement(TrainingView, { logHref: (id: string) => `/app/log/?w=${id}` }));
    const week = html.indexOf("This week");
    const progress = html.indexOf("Progress");
    expect(week).toBeGreaterThan(-1);
    expect(progress).toBeGreaterThan(week);
  });

  it("shows the loading state for the week before the data arrives", () => {
    const html = renderForTest(createElement(TrainingView, { logHref: (id: string) => `/app/log/?w=${id}` }));
    expect(html).toContain("Loading your week");
    expect(html).toContain('aria-label="Previous week"');
  });
});
