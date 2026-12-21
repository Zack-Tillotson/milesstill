import { describe, expect, it } from "vitest";
import { formatPace, paceSecondsPerUnit } from "./pace";

describe("paceSecondsPerUnit", () => {
  it("divides time by distance in the unit", () => {
    expect(paceSecondsPerUnit(10000, 3120)).toBeCloseTo(312);
    expect(paceSecondsPerUnit(1609.344, 480, "mi")).toBeCloseTo(480);
  });

  it("is null without a distance or with bad numbers", () => {
    expect(paceSecondsPerUnit(0, 600)).toBeNull();
    expect(paceSecondsPerUnit(5000, Number.NaN)).toBeNull();
    expect(paceSecondsPerUnit(-1, 600)).toBeNull();
  });
});

describe("formatPace", () => {
  it("formats minutes and seconds per kilometre", () => {
    expect(formatPace(10000, 3120)).toBe("5:12 /km");
    expect(formatPace(10000, 3125)).toBe("5:13 /km");
  });

  it("formats per mile and carries the hour when needed", () => {
    expect(formatPace(1609.344, 480, "mi")).toBe("8:00 /mi");
    expect(formatPace(1000, 3700)).toBe("1:01:40 /km");
  });

  it("is null when there is no distance", () => {
    expect(formatPace(0, 600)).toBeNull();
  });
});
