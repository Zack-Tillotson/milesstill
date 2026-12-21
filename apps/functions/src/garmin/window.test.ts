import { describe, expect, it } from "vitest";
import { importRangeFor } from "./window";

const at = (iso: string) => Date.parse(iso);

describe("importRangeFor", () => {
  it("reaches back 14 days on a first import, to tomorrow", () => {
    expect(importRangeFor({ now: at("2026-12-20T12:00:00Z") })).toEqual({ from: "2026-12-06", to: "2026-12-21" });
  });

  it("starts two days before the last successful import", () => {
    expect(importRangeFor({ lastImportAt: at("2026-12-19T23:30:00Z"), now: at("2026-12-20T12:00:00Z") })).toEqual({
      from: "2026-12-17",
      to: "2026-12-21",
    });
  });

  it("uses the UTC day of the last import, so a late-evening import still overlaps", () => {
    expect(importRangeFor({ lastImportAt: at("2026-01-01T00:10:00Z"), now: at("2026-01-02T00:10:00Z") })).toEqual({
      from: "2025-12-30",
      to: "2026-01-03",
    });
  });
});
