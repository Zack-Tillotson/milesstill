import { describe, expect, it } from "vitest";
import { createElement } from "react";
import { renderForTest } from "../../memory/renderForTest";
import { WeekPlanView } from "./WeekPlanView";

describe("WeekPlanView", () => {
  it("renders its week controls and loading state before the data arrives", () => {
    const html = renderForTest(createElement(WeekPlanView, { logHref: (id: string) => `/app/log/?w=${id}` }));
    expect(html).toContain("This week");
    expect(html).toContain("Loading your week");
    expect(html).toContain('aria-label="Previous week"');
  });
});
