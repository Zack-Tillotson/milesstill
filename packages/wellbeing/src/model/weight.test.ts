import { describe, expect, it } from "vitest";
import {
  daysBetween,
  describeWeightChange,
  formatWeight,
  isWeightKg,
  kgFromPoundsOunces,
  poundsAndOunces,
  weighInSummary,
  weighInsIn,
  weightChangeOunces,
  weightError,
  weightLimitsText,
  weightWindowStart,
} from "./weight";

describe("a weigh-in", () => {
  it("accepts 20 to 300 kilograms, and nothing outside that", () => {
    for (const kg of [20, 78.4, 300]) expect(isWeightKg(kg)).toBe(true);
    for (const kg of [19.9, 300.1, Number.NaN, "78.4", null]) expect(isWeightKg(kg)).toBe(false);
  });

  it("takes pounds and ounces, and stores kilograms to the gram", () => {
    expect(kgFromPoundsOunces(172, 13)).toBe(78.386);
    expect(kgFromPoundsOunces("172", "13")).toBe(78.386);
    expect(kgFromPoundsOunces("172", "")).toBe(kgFromPoundsOunces(172, 0));
    expect(kgFromPoundsOunces("", "")).toBeNull();
  });

  it("refuses ounces outside 0 to 15, fractions of a pound, and a weight out of range", () => {
    expect(kgFromPoundsOunces(170, 16)).toBeNull();
    expect(kgFromPoundsOunces(170.5, 0)).toBeNull();
    expect(kgFromPoundsOunces(15, 0)).toBeNull();
  });

  it("splits a stored weight into whole pounds and whole ounces, and reads back what was entered", () => {
    expect(poundsAndOunces(78.386)).toEqual({ pounds: 172, ounces: 13 });
    expect(poundsAndOunces(kgFromPoundsOunces(172, 13)!)).toEqual({ pounds: 172, ounces: 13 });
    expect(formatWeight(78.386)).toBe("172 lb 13 oz");
    expect(formatWeight(kgFromPoundsOunces(170, 0)!)).toBe("170 lb 0 oz");
  });

  it("gives the limits in pounds and ounces, and a message that names them", () => {
    expect(weightLimitsText()).toEqual({ min: "44 lb 1 oz", max: "661 lb 6 oz" });
    expect(weightError("", "")).toBeNull();
    expect(weightError(172, 13)).toBeNull();
    expect(weightError("15", "")).toBe("Enter a weight from 44 lb 1 oz to 661 lb 6 oz.");
    expect(weightError("170", "16")).toBe("Ounces go from 0 to 15.");
  });
});

describe("the weight chart's window", () => {
  it("starts the window on the first day of the oldest week, and counts days by calendar date", () => {
    expect(weightWindowStart("2026-12-31", 12)).toBe("2026-10-09");
    expect(daysBetween("2026-12-25", "2026-12-31")).toBe(6);
    expect(daysBetween("2026-03-01", "2026-03-31")).toBe(30);
  });
});

describe("the summary of weigh-ins", () => {
  it("lists the readings oldest first, and summarises the first and the latest", () => {
    const list = weighInsIn(
      new Map([
        ["2026-12-20", 77.9],
        ["2026-12-01", 78.4],
      ]),
    );
    expect(list.map((weighIn) => weighIn.date)).toEqual(["2026-12-01", "2026-12-20"]);
    const summary = weighInSummary(list);
    expect(summary).toEqual({ first: { date: "2026-12-01", kg: 78.4 }, latest: { date: "2026-12-20", kg: 77.9 } });
    expect(weightChangeOunces(summary!)).toBe(-17);
    expect(describeWeightChange(-17)).toBe("Down 1 lb 1 oz");
  });

  it("describes a change under a pound in ounces, and up or down as a sign", () => {
    expect(describeWeightChange(3)).toBe("Up 3 oz");
    expect(describeWeightChange(-20)).toBe("Down 1 lb 4 oz");
    expect(describeWeightChange(0)).toBe("No change");
  });

  it("has no summary without a weigh-in, and no change with one", () => {
    expect(weighInSummary([])).toBeNull();
    const one = weighInsIn(new Map([["2026-12-20", 77.9]]));
    expect(weightChangeOunces(weighInSummary(one)!)).toBe(0);
  });
});
