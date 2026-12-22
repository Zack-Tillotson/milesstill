import { describe, expect, it } from "vitest";
import { DEFAULT_UNIT, formatDistance, formatDuration, isDistanceUnit, otherUnit, unitLabel } from "./format";

describe("formatDistance", () => {
  it("formats kilometers to one decimal", () => {
    expect(formatDistance(8000, "km")).toBe("8.0 km");
    expect(formatDistance(42195, "km")).toBe("42.2 km");
  });
  it("formats miles to one decimal", () => {
    expect(formatDistance(8046.72, "mi")).toBe("5.0 mi");
  });
  it("rejects negative and non-finite values", () => {
    expect(() => formatDistance(-1, "km")).toThrow(RangeError);
    expect(() => formatDistance(Number.NaN, "mi")).toThrow(RangeError);
  });
});

describe("formatDuration", () => {
  it("formats under an hour as m:ss", () => {
    expect(formatDuration(47 * 60 + 10)).toBe("47:10");
    expect(formatDuration(9 * 60 + 5)).toBe("9:05");
  });
  it("formats an hour or more as h:mm:ss", () => {
    expect(formatDuration(3600 + 2 * 60 + 44)).toBe("1:02:44");
  });
  it("rounds to the nearest second and rejects invalid input", () => {
    expect(formatDuration(59.6)).toBe("1:00");
    expect(() => formatDuration(-5)).toThrow(RangeError);
  });
});

describe("unit helpers", () => {
  it("names the units, and flips between them", () => {
    expect(unitLabel("mi")).toBe("Miles");
    expect(unitLabel("km")).toBe("Kilometers");
    expect(otherUnit("mi")).toBe("km");
    expect(otherUnit("km")).toBe("mi");
  });

  it("accepts only the two units from a stored or typed value", () => {
    expect(isDistanceUnit("mi")).toBe(true);
    expect(isDistanceUnit("km")).toBe(true);
    expect(isDistanceUnit("yards")).toBe(false);
    expect(isDistanceUnit(undefined)).toBe(false);
  });

  it("uses miles by default, as the brand does", () => {
    expect(DEFAULT_UNIT).toBe("mi");
  });
});
