import { describe, expect, it } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { MilesStillProvider } from "../../Provider";
import { FeelingScale } from "./FeelingScale";

function render(props: React.ComponentProps<typeof FeelingScale>) {
  return renderToStaticMarkup(createElement(MilesStillProvider, null, createElement(FeelingScale, props)));
}

// Each option is a radio with aria-checked, in document order.
function checkedStates(html: string): boolean[] {
  return [...html.matchAll(/role="radio"[^>]*aria-checked="(true|false)"/g)].map((m) => m[1] === "true");
}

describe("FeelingScale", () => {
  it("renders ten radio options, one per value", () => {
    const html = render({ value: 3, onChange: () => undefined });
    expect(html).toContain('role="radiogroup"');
    expect(checkedStates(html)).toHaveLength(10);
  });
  it("marks only the chosen option as checked", () => {
    const states = checkedStates(render({ value: 3, onChange: () => undefined }));
    expect(states.indexOf(true)).toBe(2);
    expect(states.filter(Boolean)).toHaveLength(1);
  });
  it("checks nothing before a choice is made", () => {
    expect(checkedStates(render({ value: null, onChange: () => undefined })).some(Boolean)).toBe(false);
  });
  it("labels the scale ends and the default question", () => {
    const html = render({ value: null, onChange: () => undefined });
    expect(html).toContain("How did it feel?");
    expect(html).toContain("Easy");
    expect(html).toContain("Hard");
  });
});
