import { describe, expect, it } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { DuskRidge } from "./DuskRidge";
import { brand } from "../../tokens";

describe("DuskRidge", () => {
  it("draws one lime point of light and no more", () => {
    const html = renderToStaticMarkup(createElement(DuskRidge));
    const limeDots = html.split(brand.lime).length - 1;
    // Two stops of the glow's gradient and the centre of the light: the only lime in the hero.
    expect(limeDots).toBe(3);
    expect(html.match(new RegExp(`<circle[^>]*fill="${brand.lime}"`, "g"))?.length).toBe(1);
  });

  it("is decorative, so it is hidden from assistive technology", () => {
    expect(renderToStaticMarkup(createElement(DuskRidge))).toContain('aria-hidden="true"');
  });
});
