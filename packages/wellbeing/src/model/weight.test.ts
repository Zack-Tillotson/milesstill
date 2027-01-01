import { describe, expect, it } from "vitest";
import { daysBetween, formatWeight, kgFromInput, shownWeight, weighInSummary, weighInsIn, weightChange, weightError, weightLimitsIn, weightUnitOf, weightWindowStart, isWeightKg } from "./weight";

describe("a weigh-in", () => {
  it("accepts 20 to 300 kilograms, and nothing outside that", () => {
    for (const kg of [20, 78.4, 300]) expect(isWeightKg(kg)).toBe(true);
    for (const kg of [19.9, 300.1, Number.NaN, "78.4", null]) expect(isWeightKg(kg)).toBe(false);
  });

  it("reads the form in the unit shown, and stores kilograms to one decimal place", () => {
    expect(kgFromInput(78.4, "km")).toBe(78.4);
    expect(kgFromInput("78.44", "km")).toBe(78.4);
    expect(kgFromInput("172.9", "mi")).toBe(78.4);
    expect(kgFromInput("", "km")).toBeNull();
    expect(kgFromInput("15", "km")).toBeNull();
  });

  it("shows pounds with miles and kilograms with kilometres", () => {
    expect(weightUnitOf("mi")).toBe("lb");
    expect(weightUnitOf("km")).toBe("kg");
    expect(shownWeight(78.4, "mi")).toBe(172.8);
    expect(formatWeight(78.4, "mi")).toBe("172.8 lb");
    expect(formatWeight(78.4, "km")).toBe("78.4 kg");
  });

  it("gives the limits in the unit shown, and a message that names them", () => {
    expect(weightLimitsIn("km")).toEqual({ min: 20, max: 300 });
    expect(weightLimitsIn("mi")).toEqual({ min: 44, max: 661 });
    expect(weightError("", "km")).toBeNull();
    expect(weightError(78, "km")).toBeNull();
    expect(weightError("15", "km")).toBe("Enter a weight from 20 to 300 kg.");
    expect(weightError("15", "mi")).toBe("Enter a weight from 44 to 661 lb.");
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
    expect(weightChange(summary!, "km")).toBe(-0.5);
    expect(weightChange(summary!, "mi")).toBe(-1.1);
  });

  it("has no summary without a weigh-in, and no change with one", () => {
    expect(weighInSummary([])).toBeNull();
    const one = weighInsIn(new Map([["2026-12-20", 77.9]]));
    expect(weightChange(weighInSummary(one)!, "km")).toBe(0);
  });
});
