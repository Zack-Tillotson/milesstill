import { describe, expect, it } from "vitest";
import { createElement } from "react";
import { DrinksView, type DrinksViewProps } from "./DrinksView";
import { renderForTest } from "../../memory/renderForTest";

const html = (props: DrinksViewProps = {}) => renderForTest(createElement(DrinksView, props));

describe("DrinksView", () => {
  it("is the drinks section, a chart that reads the check-in and does not enter anything", () => {
    const out = html();
    expect(out).toContain('aria-labelledby="drinks-heading"');
    expect(out).not.toContain("<input");
  });

  it("shows the loading state before the days arrive", () => {
    expect(html()).toContain("Loading your drinks");
  });
});
