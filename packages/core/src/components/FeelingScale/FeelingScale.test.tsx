import { describe, expect, it } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { MilesStillProvider } from "../../Provider";
import { FeelingScale, feelingCaption } from "./FeelingScale";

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
  it("labels the question, and the bad and great ends", () => {
    const html = render({ value: null, onChange: () => undefined });
    expect(html).toContain("How did it feel?");
    expect(html).toContain("Bad day");
    expect(html).toContain("Great day");
  });
  it("says that 5 is a typical day, so the middle is obvious", () => {
    expect(render({ value: null, onChange: () => undefined })).toContain("5 is a typical day. Below it is a bad day, above it a good one.");
  });
  it("names the chosen number in words", () => {
    expect(render({ value: 7, onChange: () => undefined })).toContain("7 · Good day");
    expect(render({ value: null, onChange: () => undefined })).not.toContain("·");
  });
});

describe("feelingCaption", () => {
  it("gives the number and its meaning, and nothing before a choice", () => {
    expect(feelingCaption(5)).toBe("5 · Typical day");
    expect(feelingCaption(1)).toBe("1 · Awful day");
    expect(feelingCaption(10)).toBe("10 · Best day");
    expect(feelingCaption(null)).toBe("");
  });
});
