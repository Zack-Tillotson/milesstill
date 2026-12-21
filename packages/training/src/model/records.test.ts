import { describe, expect, it } from "vitest";
import {
  dominantZone,
  isFeeling,
  isHeartRateZone,
  isLogSource,
  isValidMetrics,
  isValidPlanRange,
  isWorkoutType,
} from "./records";

describe("isWorkoutType", () => {
  it("accepts the eight workout types", () => {
    for (const type of ["easy", "long", "tempo", "intervals", "recovery", "race", "rest", "cross"]) {
      expect(isWorkoutType(type)).toBe(true);
    }
  });

  it("rejects other values", () => {
    expect(isWorkoutType("run")).toBe(false);
    expect(isWorkoutType(null)).toBe(false);
  });
});

describe("isHeartRateZone", () => {
  it("accepts zones 1 to 5", () => {
    expect([1, 2, 3, 4, 5].every(isHeartRateZone)).toBe(true);
  });

  it("rejects zone 0, zone 6, and fractions", () => {
    expect(isHeartRateZone(0)).toBe(false);
    expect(isHeartRateZone(6)).toBe(false);
    expect(isHeartRateZone(2.5)).toBe(false);
    expect(isHeartRateZone("3")).toBe(false);
  });
});

describe("isFeeling", () => {
  it("accepts whole numbers 1 to 10", () => {
    expect(isFeeling(1)).toBe(true);
    expect(isFeeling(10)).toBe(true);
  });

  it("rejects 0, 11, fractions, and strings", () => {
    expect(isFeeling(0)).toBe(false);
    expect(isFeeling(11)).toBe(false);
    expect(isFeeling(5.5)).toBe(false);
    expect(isFeeling("5")).toBe(false);
  });
});

describe("isLogSource", () => {
  it("accepts manual and garmin only", () => {
    expect(isLogSource("manual")).toBe(true);
    expect(isLogSource("garmin")).toBe(true);
    expect(isLogSource("strava")).toBe(false);
  });
});

describe("isValidPlanRange", () => {
  it("accepts a start on or before the end", () => {
    expect(isValidPlanRange("2027-01-04", "2027-04-18")).toBe(true);
    expect(isValidPlanRange("2027-01-04", "2027-01-04")).toBe(true);
  });

  it("rejects an end before the start, and invalid dates", () => {
    expect(isValidPlanRange("2027-04-18", "2027-01-04")).toBe(false);
    expect(isValidPlanRange("2027-02-30", "2027-03-01")).toBe(false);
    expect(isValidPlanRange(undefined, "2027-03-01")).toBe(false);
  });
});

describe("isValidMetrics", () => {
  it("accepts zero and positive values", () => {
    expect(isValidMetrics({ distanceMetres: 0, durationSeconds: 0 })).toBe(true);
    expect(isValidMetrics({ distanceMetres: 42195, durationSeconds: 12600 })).toBe(true);
  });

  it("rejects negative, NaN, and infinite values", () => {
    expect(isValidMetrics({ distanceMetres: -1, durationSeconds: 10 })).toBe(false);
    expect(isValidMetrics({ distanceMetres: 10, durationSeconds: Number.NaN })).toBe(false);
    expect(isValidMetrics({ distanceMetres: Number.POSITIVE_INFINITY, durationSeconds: 10 })).toBe(false);
  });
});

describe("dominantZone", () => {
  it("returns the zone with the most seconds", () => {
    expect(dominantZone([10, 20, 900, 5, 0])).toBe(3);
  });

  it("gives a tie to the lower zone", () => {
    expect(dominantZone([0, 300, 300, 0, 0])).toBe(2);
  });

  it("is undefined without zone data or with no time in any zone", () => {
    expect(dominantZone(undefined)).toBeUndefined();
    expect(dominantZone([1, 2, 3])).toBeUndefined();
    expect(dominantZone([0, 0, 0, 0, 0])).toBeUndefined();
  });
});
