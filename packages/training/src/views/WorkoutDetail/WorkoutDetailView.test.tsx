import { describe, expect, it } from "vitest";
import { createElement } from "react";
import { renderForTest } from "../../memory/renderForTest";
import { WorkoutDetailView } from "./WorkoutDetailView";

describe("WorkoutDetailView", () => {
  // Effects do not run on the server, so this is the first paint: the workout is still loading.
  it("starts by loading the workout, with a way back to the week", () => {
    const html = renderForTest(createElement(WorkoutDetailView, { workoutId: "w1", backHref: "/app/" }));
    expect(html).toContain("Loading this workout");
    expect(html).toContain('href="/app/"');
    expect(html).toContain("Back to this week");
  });
});
