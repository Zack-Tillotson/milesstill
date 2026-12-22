import { describe, expect, it } from "vitest";
import { formatGoalPace, paceForUnit, paceToSecondsPerKm, raceFigures } from "./goals";

describe("goal pace", () => {
  it("is stored per kilometre and shown per mile or per kilometre", () => {
    // 5:12 per km is 8:22 per mile.
    expect(paceForUnit(312, "km")).toBe(312);
    expect(paceForUnit(312, "mi")).toBe(502);
    expect(formatGoalPace(312, "km")).toBe("5:12 /km");
    expect(formatGoalPace(312, "mi")).toBe("8:22 /mi");
  });

  it("converts a pace typed per mile back to per kilometre", () => {
    expect(paceToSecondsPerKm(502, "mi")).toBe(312);
    expect(paceToSecondsPerKm(312, "km")).toBe(312);
  });

  it("round-trips a whole-minute mile pace", () => {
    expect(paceForUnit(paceToSecondsPerKm(480, "mi"), "mi")).toBe(480);
  });
});

describe("raceFigures", () => {
  it("shows the distance and the goal pace in the unit asked for", () => {
    const race = { goalDistanceMetres: 42_194.99, goalPaceSecondsPerKm: 312 };
    expect(raceFigures(race, "mi")).toEqual([
      { term: "Distance", value: "26.2 mi" },
      { term: "Goal pace", value: "8:22 /mi" },
    ]);
    expect(raceFigures(race, "km")).toEqual([
      { term: "Distance", value: "42.2 km" },
      { term: "Goal pace", value: "5:12 /km" },
    ]);
  });

  it("is empty when the race has no distance or pace", () => {
    expect(raceFigures({}, "mi")).toEqual([]);
  });
});
