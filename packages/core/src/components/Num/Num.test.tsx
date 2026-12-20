import { describe, expect, it } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { MilesStillProvider } from "../../Provider";
import { Num } from "./Num";

describe("Num", () => {
  it("renders tabular figures", () => {
    const html = renderToStaticMarkup(createElement(MilesStillProvider, null, createElement(Num, null, "47:10")));
    expect(html).toContain("font-variant-numeric:tabular-nums");
    expect(html).toContain("47:10");
  });
});
