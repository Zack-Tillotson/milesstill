import { describe, expect, it } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { FAR_RIDGE_COLOR, HeroScene, SUN_COLOR, heroSceneCss, heroSceneTimings } from "./HeroScene";
import { brand } from "../../tokens";

const html = () => renderToStaticMarkup(createElement(HeroScene));

describe("HeroScene", () => {
  it("draws one sun, in yellow, and no lime", () => {
    // The sun's disc, plus its glow's two gradient stops.
    expect(html().split(SUN_COLOR).length - 1).toBe(3);
    expect(html().match(new RegExp(`<circle[^>]*fill="${SUN_COLOR}"`, "g"))?.length).toBe(1);
    expect(html()).not.toContain(brand.lime);
  });

  it("puts the sun behind the light purple ridge, which is behind the dark ones", () => {
    const markup = html();
    const sun = markup.indexOf(`fill="${SUN_COLOR}"`);
    const far = markup.indexOf(`fill="${FAR_RIDGE_COLOR}"`);
    const middle = markup.indexOf(`fill="${brand.noteDark}"`);
    expect(sun).toBeGreaterThan(-1);
    expect(sun).toBeLessThan(far);
    expect(far).toBeLessThan(middle);
  });

  it("makes the far ridge opaque, so the sun does not show through it", () => {
    expect(html()).not.toMatch(new RegExp(`<path[^>]*fill="${FAR_RIDGE_COLOR}"[^>]*fill-opacity`));
  });

  it("is decorative, so it is hidden from assistive technology", () => {
    expect(html()).toContain('aria-hidden="true"');
  });

  it("animates only for people who have not asked for less motion, and does not loop", () => {
    const outside = heroSceneCss.split("@keyframes")[0].replace(/@media \(prefers-reduced-motion: no-preference\) \{[\s\S]*?\n\}\n/, "");
    expect(heroSceneCss).toContain("@media (prefers-reduced-motion: no-preference)");
    expect(outside).not.toContain("animation");
    expect(heroSceneCss).not.toContain("infinite");
  });

  it("pans the ridges in sideways, and the only vertical movement is the sun rising", () => {
    expect(heroSceneCss).toContain("translateX");
    const vertical = heroSceneCss.match(/@keyframes [\w-]+ \{[^}]*translateY[^}]*\}[^}]*\}/g) ?? [];
    expect(vertical).toHaveLength(1);
    expect(vertical[0]).toContain("ms-hs-rise");
    expect(heroSceneCss).toMatch(/\.ms-hs-sun \{ animation: ms-hs-rise/);
  });

  it("starts the sun as the pan comes to rest, and ends everything within five seconds", () => {
    const { pan, drawDelay, draw, sunDelay, sun, glowDelay, glow } = heroSceneTimings;
    expect(sunDelay).toBeGreaterThanOrEqual(pan * 0.6);
    expect(sunDelay).toBeLessThanOrEqual(pan);
    for (const end of [pan, drawDelay + draw, sunDelay + sun, glowDelay + glow]) expect(end).toBeLessThanOrEqual(5);
  });

  it("raises the sun at a constant speed", () => {
    expect(heroSceneCss).toMatch(/\.ms-hs-sun \{ animation: ms-hs-rise [\d.]+s linear /);
  });

  it("draws the trail slowly", () => {
    expect(heroSceneTimings.draw).toBeGreaterThanOrEqual(4);
  });

  it("fits the box it is put in", () => {
    expect(html()).toContain("width:100%;height:100%");
  });
});
