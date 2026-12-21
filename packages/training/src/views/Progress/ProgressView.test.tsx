import { describe, expect, it } from "vitest";
import { createElement } from "react";
import { renderForTest } from "../../memory/renderForTest";
import { ProgressView } from "./ProgressView";

describe("ProgressView", () => {
  it("shows loading before the figures arrive", () => {
    expect(renderForTest(createElement(ProgressView, {}))).toContain("Loading your progress");
  });
});
