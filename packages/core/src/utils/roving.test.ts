import { describe, expect, it } from "vitest";
import { nextRadioIndex } from "./roving";

describe("nextRadioIndex", () => {
  it("moves forward and back", () => {
    expect(nextRadioIndex("ArrowRight", 3, 10)).toBe(4);
    expect(nextRadioIndex("ArrowLeft", 3, 10)).toBe(2);
    expect(nextRadioIndex("ArrowDown", 0, 5)).toBe(1);
    expect(nextRadioIndex("ArrowUp", 2, 5)).toBe(1);
  });
  it("wraps at both ends", () => {
    expect(nextRadioIndex("ArrowRight", 9, 10)).toBe(0);
    expect(nextRadioIndex("ArrowLeft", 0, 10)).toBe(9);
  });
  it("jumps to the ends with Home and End", () => {
    expect(nextRadioIndex("Home", 6, 10)).toBe(0);
    expect(nextRadioIndex("End", 2, 5)).toBe(4);
  });
  it("returns null for other keys and empty groups", () => {
    expect(nextRadioIndex("Enter", 1, 5)).toBeNull();
    expect(nextRadioIndex("ArrowRight", 0, 0)).toBeNull();
  });
});
