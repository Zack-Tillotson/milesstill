import { describe, expect, it } from "vitest";
import { createElement } from "react";
import { WeightView, type WeightViewProps } from "./WeightView";
import { renderForTest } from "../../memory/renderForTest";

const html = (props: WeightViewProps = {}) => renderForTest(createElement(WeightView, props));

describe("WeightView", () => {
  it("is the weight section, a chart that reads the check-in and does not enter anything", () => {
    const out = html();
    expect(out).toContain('aria-labelledby="weight-heading"');
    expect(out).toContain("<h2");
    expect(out).not.toContain("<input");
  });

  it("shows the loading state before the weigh-ins arrive", () => {
    expect(html()).toContain("Loading your weight");
  });
});
