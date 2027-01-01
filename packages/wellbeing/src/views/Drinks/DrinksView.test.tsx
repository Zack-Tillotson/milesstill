import { describe, expect, it } from "vitest";
import { createElement } from "react";
import { DrinksView, type DrinksViewProps } from "./DrinksView";
import { renderForTest } from "../../memory/renderForTest";

const html = (props: DrinksViewProps = {}) => renderForTest(createElement(DrinksView, props));

describe("DrinksView", () => {
  it("is a section named Drinks, which says what it is for and that it is kept apart", () => {
    const out = html();
    expect(out).toContain('aria-labelledby="drinks-heading"');
    expect(out).toContain("Log how many drinks you had on a day.");
    expect(out).toContain("kept apart from your training and your diary entries");
  });

  it("shows the loading state before the days arrive, and not the form or the chart", () => {
    const out = html();
    expect(out).toContain("Loading your drinks");
    expect(out).not.toContain("Clear this day");
  });
});
