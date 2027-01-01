import { describe, expect, it } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { MilesStillProvider } from "@milesstill/core";
import { DrinkField } from "./DrinkField";

const render = (props: Partial<React.ComponentProps<typeof DrinkField>> = {}) =>
  renderToStaticMarkup(createElement(MilesStillProvider, null, createElement(DrinkField, { value: "", onChange: () => undefined, ...props })));

describe("DrinkField", () => {
  it("is labelled Drinks, and a blank field reads as none", () => {
    const html = render();
    expect(html).toContain("Drinks");
    expect(html).toContain('placeholder="None"');
  });

  it("shows the error under the field", () => {
    expect(render({ value: 80, error: "Enter a whole number from 0 to 50." })).toContain("Enter a whole number from 0 to 50.");
  });
});
