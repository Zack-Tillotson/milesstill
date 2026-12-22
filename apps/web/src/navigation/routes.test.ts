import { existsSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { icons } from "@milesstill/core";
import { appRoutes, publicRoutes } from "./routes";

const appDir = fileURLToPath(new URL("../../app", import.meta.url));
const all = [...appRoutes, ...publicRoutes];

/** "/app/log/" lives at app/app/log/page.tsx; "/" at app/page.tsx. */
const pageFileFor = (path: string) => join(appDir, path, "page.tsx");

function pageFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) return pageFiles(full);
    return name === "page.tsx" ? [full] : [];
  });
}

describe("route registry", () => {
  it("has no duplicate ids", () => {
    const seen = all.map((r) => r.id);
    expect(seen.filter((id, i) => seen.indexOf(id) !== i)).toEqual([]);
  });

  it("has no duplicate paths", () => {
    const seen = all.map((r) => r.path);
    expect(seen.filter((p, i) => seen.indexOf(p) !== i)).toEqual([]);
  });

  it("uses paths that start and end with a slash", () => {
    for (const { path } of all) {
      expect(path.startsWith("/") && path.endsWith("/"), path).toBe(true);
    }
  });

  it("keeps every signed-in route under /app/", () => {
    for (const { path } of appRoutes) expect(path.startsWith("/app/"), path).toBe(true);
  });

  it("has a page file for every route", () => {
    const missing = all.filter((r) => !existsSync(pageFileFor(r.path))).map((r) => r.path);
    expect(missing).toEqual([]);
  });

  it("has a route for every page file", () => {
    const known = new Set(all.map((r) => pageFileFor(r.path)));
    const orphans = pageFiles(appDir).filter((file) => !known.has(file));
    expect(orphans).toEqual([]);
  });

  it("uses only icons that exist", () => {
    for (const route of appRoutes) expect(icons[route.icon], route.id).toBeDefined();
  });

  it("names requirements as FR-nnn", () => {
    for (const route of all) for (const id of route.requirements) expect(id, route.id).toMatch(/^FR-\d{3}$/);
  });

  it("picks dynamic records by one-letter query parameters", () => {
    for (const route of all) for (const q of route.query ?? []) expect(q, route.id).toMatch(/^[a-z]$/);
  });
});
