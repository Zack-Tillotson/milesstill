import { describe, expect, it } from "vitest";
import { distanceInputValue, metresToUnit, unitToMetres } from "./distance";

describe("metresToUnit", () => {
  it("converts meters to kilometers and miles", () => {
    expect(metresToUnit(8000, "km")).toBe(8);
    expect(metresToUnit(1609.344, "mi")).toBeCloseTo(1, 10);
  });
});

describe("unitToMetres", () => {
  it("converts kilometers and miles to meters", () => {
    expect(unitToMetres(1.23, "km")).toBe(1230);
    expect(unitToMetres(1, "mi")).toBe(1609.3);
  });
  it("rounds away float noise to 0.1 m", () => {
    expect(unitToMetres(0.1 + 0.2, "km")).toBe(300);
  });
});

describe("distanceInputValue", () => {
  it("shows two decimal places in the chosen unit", () => {
    expect(distanceInputValue(8046.7, "mi")).toBe(5);
    expect(distanceInputValue(10000 / 3, "km")).toBe(3.33);
  });
  it("keeps null as null", () => {
    expect(distanceInputValue(null, "km")).toBeNull();
  });
  it("round-trips a value the athlete typed", () => {
    expect(distanceInputValue(unitToMetres(12.5, "km"), "km")).toBe(12.5);
  });
});
