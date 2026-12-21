import { describe, expect, it } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { MilesStillProvider } from "../../Provider";
import { Wordmark, type WordmarkVariant } from "./Wordmark";

const render = (props: { variant?: WordmarkVariant; height?: number } = {}, scheme?: "light" | "dark") =>
  renderToStaticMarkup(createElement(MilesStillProvider, { forceColorScheme: scheme, children: createElement(Wordmark, props) }));

describe("Wordmark", () => {
  it("is labelled as the product name, for screen readers", () => {
    const html = render();
    expect(html).toContain('role="img"');
    expect(html).toContain('aria-label="Miles Still"');
  });

  it("keeps its aspect ratio at any height", () => {
    const html = render({ height: 40 });
    expect(html).toContain('height="40"');
    expect(html).toMatch(/width="189\.\d+"/);
  });

  it("follows the colour scheme when set to auto: violet i on light, lime i on dark", () => {
    expect(render({ variant: "auto" }, "light")).toContain("#5B46B8");
    expect(render({ variant: "auto" }, "dark")).toContain("#C6F135");
  });
});
