import { describe, expect, it } from "vitest";
import { createElement } from "react";
import { renderForTest } from "../../memory/renderForTest";
import { ImportedRunView } from "./ImportedRunView";

describe("ImportedRunView", () => {
  it("shows loading until the run arrives", () => {
    const html = renderForTest(createElement(ImportedRunView, { logId: "g1", date: "2026-12-19" }));
    expect(html).toContain("Loading this run");
  });
});
