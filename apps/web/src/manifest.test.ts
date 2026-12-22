import { describe, expect, it } from "vitest";
import { existsSync, readFileSync } from "node:fs";
import manifest from "../app/manifest";
import { appRoutes } from "./navigation/routes";

const m = manifest();
const publicFile = (src: string) => `${__dirname}/../public${src}`;

/** The width and height in a PNG's header. */
function pngSize(path: string): { width: number; height: number } {
  const bytes = readFileSync(path);
  return { width: bytes.readUInt32BE(16), height: bytes.readUInt32BE(20) };
}

describe("the web app manifest", () => {
  it("names the app, and says what it is", () => {
    expect(m.name).toBe("Miles Still");
    expect(m.short_name).toBe("Miles Still");
    expect(m.description).toContain("We keep track. You keep going.");
    expect(m.lang).toBe("en");
  });

  it("opens as an app on Training, and covers the whole site", () => {
    expect(m.display).toBe("standalone");
    expect(m.start_url).toBe("/app/");
    expect(m.scope).toBe("/");
    expect(m.id).toBe("/app/");
    expect(appRoutes.some((route) => route.path === m.start_url)).toBe(true);
  });

  it("uses the brand's ink for the window and the splash screen", () => {
    expect(m.theme_color).toBe("#12161A");
    expect(m.background_color).toBe("#12161A");
    // The page's own theme colour (layout.tsx) is the same.
    expect(readFileSync(`${__dirname}/../app/layout.tsx`, "utf8")).toContain('themeColor: "#12161A"');
  });

  it("has icons that exist, at the sizes the manifest says", () => {
    expect(m.icons?.length).toBeGreaterThanOrEqual(3);
    for (const icon of m.icons ?? []) {
      const path = publicFile(icon.src);
      expect(existsSync(path), icon.src).toBe(true);
      const [width, height] = (icon.sizes ?? "").split("x").map(Number);
      expect(pngSize(path), icon.src).toEqual({ width, height });
    }
  });

  it("has the sizes Chrome needs to offer an install, and a maskable icon for Android", () => {
    const sizes = (m.icons ?? []).filter((icon) => icon.purpose === "any").map((icon) => icon.sizes);
    expect(sizes).toContain("192x192");
    expect(sizes).toContain("512x512");
    expect((m.icons ?? []).some((icon) => icon.purpose === "maskable" && icon.sizes === "512x512")).toBe(true);
  });

  it("has shortcuts that go to real pages inside the scope", () => {
    const paths = new Set(appRoutes.map((route) => route.path));
    expect(m.shortcuts?.length).toBeGreaterThan(0);
    for (const shortcut of m.shortcuts ?? []) {
      expect(paths.has(shortcut.url), shortcut.url).toBe(true);
      expect(shortcut.url.startsWith(m.scope ?? "/")).toBe(true);
    }
  });
});
