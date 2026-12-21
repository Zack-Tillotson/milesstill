import { describe, expect, it } from "vitest";
import { createElement } from "react";
import { renderForTest } from "../../memory/renderForTest";
import { RunListView } from "./RunListView";

describe("RunListView", () => {
  it("shows loading before the runs arrive", () => {
    const html = renderForTest(createElement(RunListView, { athleteId: "a", from: "2026-12-14", to: "2026-12-20" }));
    expect(html).toContain("Loading runs");
  });
});
