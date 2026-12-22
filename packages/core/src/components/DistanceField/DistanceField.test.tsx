import { describe, expect, it } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { MilesStillProvider } from "../../Provider";
import { DistanceField } from "./DistanceField";

function render(props: React.ComponentProps<typeof DistanceField>) {
  return renderToStaticMarkup(createElement(MilesStillProvider, null, createElement(DistanceField, props)));
}

describe("DistanceField", () => {
  it("shows meters converted to kilometers", () => {
    const html = render({ label: "Distance", value: 8000, unit: "km", onChange: () => undefined });
    expect(html).toContain('value="8"');
    expect(html).toContain(">km</span>");
    expect(html).toContain('aria-label="Distance (km)"');
  });
  it("shows meters converted to miles", () => {
    const html = render({ label: "Distance", value: 8046.72, unit: "mi", onChange: () => undefined });
    expect(html).toContain('value="5"');
    expect(html).toContain(">mi</span>");
  });
  it("shows an empty input for null", () => {
    expect(render({ label: "Distance", value: null, unit: "km", onChange: () => undefined })).not.toMatch(/value="\d/);
  });
  it("shows the error", () => {
    expect(render({ label: "Distance", value: 0, unit: "km", error: "Enter a distance", onChange: () => undefined })).toContain(
      "Enter a distance",
    );
  });
});
