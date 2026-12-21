import { describe, expect, it } from "vitest";
import { daysUntil, formatDateKey, formatInstant } from "./format";

describe("format", () => {
  it("formats a date key", () => {
    expect(formatDateKey("2026-12-19")).toBe("19 Dec 2026");
  });
  it("formats an instant in UTC", () => {
    expect(formatInstant(Date.UTC(2026, 11, 21, 9, 5))).toBe("21 Dec, 09:05 UTC");
  });
  it("counts whole days up, never below zero", () => {
    const now = Date.UTC(2026, 11, 20);
    expect(daysUntil(now + 1, now)).toBe(1);
    expect(daysUntil(now + 2 * 86_400_000, now)).toBe(2);
    expect(daysUntil(now - 5, now)).toBe(0);
  });
});
