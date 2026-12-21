import { describe, expect, it } from "vitest";
import { MAX_REPEAT_WEEKS, checkRepeat, repeatDates } from "./repeat";

// 2027-01-04 is a Monday.
const MONDAY = "2027-01-04";

describe("repeatDates", () => {
  it("puts a Monday workout on Monday, Wednesday and Friday for three weeks", () => {
    expect(repeatDates(MONDAY, [0, 2, 4], 3)).toEqual([
      "2027-01-04", "2027-01-06", "2027-01-08",
      "2027-01-11", "2027-01-13", "2027-01-15",
      "2027-01-18", "2027-01-20", "2027-01-22",
    ]);
  });

  it("counts the week of the workout as the first week", () => {
    expect(repeatDates(MONDAY, [0], 1)).toEqual(["2027-01-04"]);
    expect(repeatDates(MONDAY, [0], 2)).toEqual(["2027-01-04", "2027-01-11"]);
  });

  it("works from any day of the week, using that week's Monday as the start", () => {
    // 2027-01-07 is a Thursday; Wednesday of that week is 2027-01-06, which is earlier.
    expect(repeatDates("2027-01-07", [2, 5], 1)).toEqual(["2027-01-06", "2027-01-09"]);
  });

  it("does not repeat a date when the same day is chosen twice", () => {
    expect(repeatDates(MONDAY, [0, 0], 1)).toEqual(["2027-01-04"]);
  });

  it("crosses a month and year end", () => {
    expect(repeatDates("2026-12-28", [0, 4], 2)).toEqual(["2026-12-28", "2027-01-01", "2027-01-04", "2027-01-08"]);
  });

  it("ignores days that are not Monday to Sunday, and a bad date", () => {
    expect(repeatDates(MONDAY, [7, -1, 1.5, 0], 1)).toEqual(["2027-01-04"]);
    expect(repeatDates("nope", [0], 1)).toEqual([]);
  });
});

describe("checkRepeat", () => {
  const range = { from: "2027-01-04", to: "2027-01-24" };

  it("accepts a repeat that fits inside the plan", () => {
    const check = checkRepeat(MONDAY, [0, 2, 4], 3, range);
    expect(check.error).toBeUndefined();
    expect(check.dates).toHaveLength(9);
  });

  it("refuses a repeat that runs past the end of the plan, and says how many", () => {
    const check = checkRepeat(MONDAY, [0, 2, 4], 4, range);
    expect(check.outside).toBe(3);
    expect(check.error).toContain("3 copies fall outside the plan's dates");
  });

  it("refuses no days, and a number of weeks that is out of range", () => {
    expect(checkRepeat(MONDAY, [], 2, range).error).toBe("Choose at least one day.");
    expect(checkRepeat(MONDAY, [0], 0, range).error).toContain("1 to");
    expect(checkRepeat(MONDAY, [0], MAX_REPEAT_WEEKS + 1, range).error).toContain("1 to");
  });

  it("does not limit the dates when the plan's dates are not set", () => {
    expect(checkRepeat(MONDAY, [0], 3, null).dates).toHaveLength(3);
  });
});
