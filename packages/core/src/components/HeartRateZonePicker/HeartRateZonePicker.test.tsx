import { describe, expect, it } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { MilesStillProvider } from "../../Provider";
import { HeartRateZonePicker } from "./HeartRateZonePicker";

function render(props: React.ComponentProps<typeof HeartRateZonePicker>) {
  return renderToStaticMarkup(createElement(MilesStillProvider, null, createElement(HeartRateZonePicker, props)));
}

describe("HeartRateZonePicker", () => {
  it("renders the five zones with their names", () => {
    const html = render({ value: null, onChange: () => undefined });
    for (const name of ["Recovery", "Easy", "Aerobic", "Threshold", "VO2 max"]) expect(html).toContain(name);
    for (const z of ["Z1", "Z2", "Z3", "Z4", "Z5"]) expect(html).toContain(z);
  });
  it("marks only the chosen zone as checked", () => {
    const html = render({ value: 4, onChange: () => undefined });
    const checked = [...html.matchAll(/role="radio"[^>]*aria-checked="(true|false)"/g)].map((m) => m[1]);
    expect(checked).toEqual(["false", "false", "false", "true", "false"]);
  });
  it("shows the error", () => {
    expect(render({ value: null, error: "Choose a zone", onChange: () => undefined })).toContain("Choose a zone");
  });
});
