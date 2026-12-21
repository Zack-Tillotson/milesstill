import { describe, expect, it } from "vitest";
import { createElement } from "react";
import { renderForTest } from "../../memory/renderForTest";
import { LogRunView } from "./LogRunView";

describe("LogRunView", () => {
  it("shows the log form for a new run, with the date, distance, time and save", () => {
    const html = renderForTest(createElement(LogRunView, {}));
    expect(html).toContain("Log a run");
    expect(html).toContain('type="date"');
    expect(html).toContain("Distance");
    expect(html).toContain("Save run");
  });

  it("shows loading while a planned run is looked up", () => {
    const html = renderForTest(createElement(LogRunView, { workoutId: "w1" }));
    expect(html).toContain("Loading the planned run");
    expect(html).not.toContain("Save run");
  });
});
