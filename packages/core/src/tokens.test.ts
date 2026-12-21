import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { brand, brandViolet, darkMode, lightMode, rule, shades, textMuted } from "./tokens";

// The spec file is the source of truth. This test fails if the code drifts from it.
const spec = JSON.parse(
  readFileSync(fileURLToPath(new URL("../../../docs/brand/tokens.json", import.meta.url)), "utf-8"),
);
const light = spec.color.light;
const dark = spec.color.dark;

describe("brand tokens match docs/brand/tokens.json", () => {
  it("brand colours", () => {
    expect(brand.ink).toBe(light.brandInk);
    expect(brand.lilac).toBe(light.brandLilac);
    expect(brand.violet).toBe(light.brandViolet);
    expect(brand.lime).toBe(light.boomLime);
    expect(brand.note).toBe(light.noteTint);
    expect(brand.noteDark).toBe(dark.noteTint);
  });

  it("each shade ramp has the spec base colour at shade 6", () => {
    expect(shades.interactive[6]).toBe(light.interactive);
    expect(shades.success[6]).toBe(light.success);
    expect(shades.warning[6]).toBe(light.warning);
    expect(shades.error[6]).toBe(light.error);
    expect(shades.info[6]).toBe(light.info);
  });

  it("rules and the brand violet", () => {
    expect(rule.light).toBe(light.rule);
    expect(rule.dark).toBe(dark.rule);
    expect(brandViolet.light).toBe(light.brandViolet);
    expect(brandViolet.dark).toBe(dark.brandViolet);
  });

  it("muted text", () => {
    expect(textMuted.light).toBe(light.textMuted);
    expect(textMuted.dark).toBe(dark.textMuted);
  });

  it("dark-mode interactive and status colours", () => {
    expect(darkMode.interactive).toBe(dark.interactive);
    expect(darkMode.interactiveHover).toBe(dark.interactiveHover);
    expect(darkMode.onInteractive).toBe(dark.onInteractive);
    expect(darkMode.success).toBe(dark.success);
    expect(darkMode.warning).toBe(dark.warning);
    expect(darkMode.error).toBe(dark.error);
    expect(darkMode.info).toBe(dark.info);
    expect(lightMode.onInteractive).toBe(light.onInteractive);
  });

  it("every ramp has ten shades", () => {
    for (const ramp of Object.values(shades)) expect(ramp).toHaveLength(10);
  });
});
