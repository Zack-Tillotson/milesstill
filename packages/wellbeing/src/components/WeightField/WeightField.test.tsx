import { describe, expect, it } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { MilesStillProvider } from "@milesstill/core";
import { WeightField } from "./WeightField";

const render = (props: Partial<React.ComponentProps<typeof WeightField>> = {}) =>
  renderToStaticMarkup(
    createElement(
      MilesStillProvider,
      null,
      createElement(WeightField, { pounds: "", ounces: "", onPoundsChange: () => undefined, onOuncesChange: () => undefined, ...props }),
    ),
  );

describe("WeightField", () => {
  it("is one labelled measurement, with pounds and ounces inside it", () => {
    const html = render();
    expect(html).toContain("Weight");
    expect(html).toContain('aria-label="Pounds"');
    expect(html).toContain('aria-label="Ounces"');
  });

  it("shows the error under the measurement", () => {
    expect(render({ pounds: 172, ounces: 20, error: "Ounces go from 0 to 15." })).toContain("Ounces go from 0 to 15.");
  });
});
