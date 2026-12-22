import { describe, expect, it } from "vitest";
import { DEFAULT_PREFERENCES, parsePreferences } from "./preferences";

describe("parsePreferences", () => {
  it("reads a stored unit", () => {
    expect(parsePreferences({ units: "km" })).toEqual({ units: "km" });
    expect(parsePreferences({ units: "mi" })).toEqual({ units: "mi" });
  });

  it("reads nothing from a value that is not a unit, so a bad record never breaks a page", () => {
    expect(parsePreferences(null)).toBeNull();
    expect(parsePreferences("km")).toBeNull();
    expect(parsePreferences({ units: "yards" })).toBeNull();
    expect(parsePreferences({})).toBeNull();
  });

  it("defaults to miles", () => {
    expect(DEFAULT_PREFERENCES).toEqual({ units: "mi" });
  });
});
