import { describe, expect, it } from "vitest";
import { countdownText, daysBetween } from "./countdown";

describe("daysBetween", () => {
  it("counts whole calendar days, across a month and a year end", () => {
    expect(daysBetween("2027-03-10", "2027-03-31")).toBe(21);
    expect(daysBetween("2026-12-20", "2027-01-03")).toBe(14);
  });

  it("is zero on the same day, and negative when the date has passed", () => {
    expect(daysBetween("2027-03-10", "2027-03-10")).toBe(0);
    expect(daysBetween("2027-03-10", "2027-03-06")).toBe(-4);
  });

  it("is not shortened or lengthened by a clock change", () => {
    // The clocks go forward in the UK on 28 March 2027. The count is still whole days.
    expect(daysBetween("2027-03-27", "2027-03-29")).toBe(2);
  });
});

describe("countdownText", () => {
  it("counts the days, with a singular for one", () => {
    expect(countdownText("Coastal Marathon", 21)).toBe("21 days to Coastal Marathon");
    expect(countdownText("Coastal Marathon", 2)).toBe("2 days to Coastal Marathon");
    expect(countdownText("Coastal Marathon", 1)).toBe("1 day to Coastal Marathon");
  });

  it("says the race is today, and how long ago it was after the day", () => {
    expect(countdownText("Coastal Marathon", 0)).toBe("Coastal Marathon is today");
    expect(countdownText("Coastal Marathon", -1)).toBe("Coastal Marathon was 1 day ago");
    expect(countdownText("Coastal Marathon", -4)).toBe("Coastal Marathon was 4 days ago");
  });
});
