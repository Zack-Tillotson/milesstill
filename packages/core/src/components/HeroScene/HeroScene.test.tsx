import { describe, expect, it } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { HeroScene, SUN_COLOR, heroSceneCss, heroSceneTimings } from "./HeroScene";
import { brand } from "../../tokens";

const html = (props: { paused?: boolean } = {}) => renderToStaticMarkup(createElement(HeroScene, props));

/** The y of a ridge's skyline at a given x, read from the first skyline path in the markup. */
function skylineY(markup: string, pathIndex: number, x: string): string | undefined {
  const d = [...markup.matchAll(/<path d="(M[^"]*)" fill="none"/g)][pathIndex]?.[1] ?? "";
  return new RegExp(`(?:M|L)${x} ([\\d.]+)`).exec(d)?.[1];
}

describe("HeroScene", () => {
  it("draws one sun, in yellow, and no lime", () => {
    expect(html().match(new RegExp(`<circle[^>]*fill="${SUN_COLOR}"`, "g"))?.length).toBe(1);
    expect(html().split(SUN_COLOR).length - 1).toBe(1);
    expect(html()).not.toContain(brand.lime);
  });

  it("is line art: no gradients, no glow, no filters", () => {
    expect(html()).not.toMatch(/Gradient|<filter|<mask|blur/i);
  });

  it("puts the sun behind the far ridge, which is behind the near one", () => {
    const markup = html();
    const sun = markup.indexOf(`fill="${SUN_COLOR}"`);
    const inks = [...markup.matchAll(new RegExp(`<path[^>]*fill="${brand.ink}"`, "g"))].map((m) => m.index ?? -1);
    expect(inks).toHaveLength(2);
    expect(sun).toBeGreaterThan(-1);
    expect(sun).toBeLessThan(inks[0]);
    expect(inks[0]).toBeLessThan(inks[1]);
  });

  it("draws each ridge's skyline as a thin lilac line", () => {
    expect(html().match(new RegExp(`stroke="${brand.lilac}"`, "g"))).toHaveLength(2);
  });

  it("repeats each ridge exactly, so the loop has no seam", () => {
    const markup = html();
    for (const ridge of [0, 1]) {
      const start = skylineY(markup, ridge, "0.0");
      expect(start).toBeDefined();
      // One tile along (1440), and the end of the layer (5 tiles, 7200), are at the same height as the start.
      expect(skylineY(markup, ridge, "1440.0")).toBe(start);
      expect(skylineY(markup, ridge, "5760.0")).toBe(start);
    }
  });

  it("scrolls for ever, in a straight line and at a constant speed, one tile per loop", () => {
    expect(heroSceneCss).toMatch(/\.ms-hs-far \{ animation: ms-hs-drift [\d.]+s linear infinite; \}/);
    expect(heroSceneCss).toMatch(/\.ms-hs-near \{ animation: ms-hs-drift [\d.]+s linear infinite; \}/);
    expect(heroSceneCss).toContain("translateX(-20%)");
    expect(heroSceneCss).not.toContain("translateY");
  });

  it("moves the near ridge faster than the far one", () => {
    expect(heroSceneTimings.near).toBeLessThan(heroSceneTimings.far);
  });

  it("never moves the sun", () => {
    expect(heroSceneCss).not.toMatch(/\.ms-hs-sun \{ animation/);
  });

  it("animates only for people who have not asked for less motion", () => {
    const outside = heroSceneCss.split("@keyframes")[0].replace(/@media \(prefers-reduced-motion: no-preference\) \{[\s\S]*?\n\}\n/, "");
    expect(heroSceneCss).toContain("@media (prefers-reduced-motion: no-preference)");
    expect(outside).not.toContain("animation");
  });

  it("animates its layers on the compositor, as HTML elements with their own layer", () => {
    expect(heroSceneCss).toMatch(/\.ms-hs-layer \{[^}]*will-change: transform/);
    expect(html()).toMatch(/<div class="ms-hs-layer ms-hs-far">/);
  });

  it("can be paused, and says so on the element", () => {
    // The stylesheet mentions the attribute, so look at the element.
    expect(html({ paused: true })).toMatch(/<div class="ms-hs"[^>]*data-paused/);
    expect(html()).not.toMatch(/<div class="ms-hs"[^>]*data-paused/);
    expect(heroSceneCss).toContain("animation-play-state: paused");
  });

  it("is decorative, so it is hidden from assistive technology", () => {
    expect(html()).toContain('aria-hidden="true"');
  });
});
