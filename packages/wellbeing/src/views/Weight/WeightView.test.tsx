import { describe, expect, it } from "vitest";
import { createElement } from "react";
import { WeightView, type WeightViewProps } from "./WeightView";
import { renderForTest } from "../../memory/renderForTest";

const html = (props: WeightViewProps = {}) => renderForTest(createElement(WeightView, props));

describe("WeightView", () => {
  it("is a section named Weight, that says it is optional and kept apart", () => {
    const out = html();
    expect(out).toContain('aria-labelledby="weight-heading"');
    expect(out).toContain("An optional weigh-in on a day.");
    expect(out).toContain("Kept apart from your training and your diary entries.");
  });

  it("shows the loading state before the weigh-ins arrive, and not the form", () => {
    const out = html();
    expect(out).toContain("Loading your weight");
    expect(out).not.toContain("Clear this day");
  });
});
