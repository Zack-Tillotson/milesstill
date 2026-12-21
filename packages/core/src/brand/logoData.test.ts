import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { appIcons, wordmarks } from "./logoData";

// The generated logo data must match the SVG files it came from (docs/brand/logo). If this fails, run
// `node scripts/build-logo-data.mjs`.
const logo = (name: string) => readFileSync(fileURLToPath(new URL(`../../../../docs/brand/logo/${name}`, import.meta.url)), "utf8");

describe("logo data", () => {
  it("matches the wordmark files, path for path", () => {
    const onWhite = [...logo("miles-still-on-white.svg").matchAll(/<path d="([^"]+)" fill="([^"]+)"\/>/g)];
    expect(wordmarks.onWhite.map((p) => p.d)).toEqual(onWhite.map((m) => m[1]));
    expect(wordmarks.onWhite.map((p) => p.fill)).toEqual(onWhite.map((m) => m[2]));
  });

  it("colours the whole i in the brand colour, in both wordmark versions", () => {
    expect(wordmarks.onWhite.some((p) => p.fill === "#5B46B8")).toBe(true);
    expect(wordmarks.onInk.some((p) => p.fill === "#C6F135")).toBe(true);
  });

  it("builds the icon on its rounded square, with the mi in the brand colour", () => {
    expect(appIcons.ink.rect.fill).toBe("#12161A");
    expect(appIcons.ink.paths.some((p) => p.fill === "#C6F135")).toBe(true);
    expect(logo("icon-mi-ink.svg")).toContain(appIcons.ink.paths[0].d);
  });
});
