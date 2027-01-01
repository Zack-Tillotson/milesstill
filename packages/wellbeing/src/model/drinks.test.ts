import { describe, expect, it } from "vitest";
import { countFromInput, drinkError, drinkWeeks, drinkWindowStart, isDrinkCount } from "./drinks";

describe("a day's drink count", () => {
  it("accepts whole numbers from 0 to 50, and nothing else", () => {
    for (const count of [0, 1, 50]) expect(isDrinkCount(count)).toBe(true);
    for (const count of [-1, 51, 2.5, Number.NaN, "3", null]) expect(isDrinkCount(count)).toBe(false);
  });

  it("reads the form's value as a count, or null when it is empty or out of range", () => {
    expect(countFromInput(3)).toBe(3);
    expect(countFromInput("0")).toBe(0);
    expect(countFromInput(" 4 ")).toBe(4);
    expect(countFromInput("")).toBeNull();
    expect(countFromInput(51)).toBeNull();
    expect(countFromInput("2.5")).toBeNull();
  });

  it("says what to enter when the form's value is not a count, and nothing when it is", () => {
    expect(drinkError("")).toBe("Enter a whole number from 0 to 50.");
    expect(drinkError(2)).toBeNull();
  });
});

describe("the drinks chart's weeks", () => {
  const today = "2026-12-31";

  it("starts the window on the first day of the oldest block, so every block is inside it", () => {
    expect(drinkWindowStart(today, 12)).toBe("2026-10-09");
    expect(drinkWindowStart(today, 1)).toBe("2026-12-25");
  });

  it("makes seven-day blocks ending today, oldest first, with the last one ending today", () => {
    const weeks = drinkWeeks(new Map(), today, 3);
    expect(weeks.map((week) => [week.from, week.to])).toEqual([
      ["2026-12-11", "2026-12-17"],
      ["2026-12-18", "2026-12-24"],
      ["2026-12-25", "2026-12-31"],
    ]);
  });

  it("totals the counts in each block, and counts only the days that were logged", () => {
    const drinks = new Map([
      ["2026-12-25", 0],
      ["2026-12-27", 4],
      ["2026-12-31", 2],
      ["2026-12-24", 9],
    ]);
    const [last] = drinkWeeks(drinks, today, 1);
    expect(last).toEqual({ from: "2026-12-25", to: "2026-12-31", total: 6, daysLogged: 3 });
  });

  it("shows a block with no logged days as not logged, with no total", () => {
    const [only] = drinkWeeks(new Map([["2026-11-01", 5]]), today, 1);
    expect(only).toEqual({ from: "2026-12-25", to: "2026-12-31", total: 0, daysLogged: 0 });
  });
});
