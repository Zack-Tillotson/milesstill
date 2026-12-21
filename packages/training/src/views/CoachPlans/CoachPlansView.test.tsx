import { describe, expect, it } from "vitest";
import { createElement } from "react";
import { renderForTest } from "../../memory/renderForTest";
import { CoachPlansView } from "./CoachPlansView";

describe("CoachPlansView", () => {
  it("renders its heading, the new plan link and the loading state before the data arrives", () => {
    const html = renderForTest(
      createElement(CoachPlansView, {
        athletes: [{ athleteId: "a", displayName: "Alex Chen" }],
        editHref: (id: string) => `/app/coach/plans/?p=${id}`,
        newHref: "/app/coach/plans/?p=new",
      }),
    );
    expect(html).toContain("Plans");
    expect(html).toContain("Loading your plans");
    expect(html).toContain('href="/app/coach/plans/?p=new"');
  });
});
