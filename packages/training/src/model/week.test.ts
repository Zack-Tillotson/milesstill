import { describe, expect, it } from "vitest";
import {
  formatDayMonth,
  formatLongDate,
  formatWeekRange,
  inRange,
  recentWeekStarts,
  shiftWeek,
  weekDays,
  weekRange,
  weekStartOf,
  weekdayIndex,
  weekdayLabel,
} from "./week";

describe("weekStartOf", () => {
  it("returns the Monday of the week, including for a Sunday", () => {
    expect(weekStartOf("2026-12-20")).toBe("2026-12-14"); // Sunday
    expect(weekStartOf("2026-12-14")).toBe("2026-12-14"); // Monday
    expect(weekStartOf("2026-12-18")).toBe("2026-12-14"); // Friday
  });

  it("crosses a year end and a leap day", () => {
    expect(weekStartOf("2027-01-01")).toBe("2026-12-28");
    expect(weekStartOf("2028-03-01")).toBe("2028-02-28");
  });
});

describe("weekdayIndex", () => {
  it("counts Monday as 0 and Sunday as 6", () => {
    expect(weekdayIndex("2026-12-14")).toBe(0);
    expect(weekdayIndex("2026-12-20")).toBe(6);
    expect(weekdayLabel("2026-12-20")).toBe("Sun");
  });

  it("refuses something that is not a date", () => {
    expect(() => weekdayIndex("2026-02-30")).toThrow(RangeError);
  });
});

describe("weekDays and weekRange", () => {
  it("lists seven days from Monday to Sunday", () => {
    const days = weekDays("2026-12-14");
    expect(days).toHaveLength(7);
    expect(days[0]).toBe("2026-12-14");
    expect(days[6]).toBe("2026-12-20");
    expect(weekRange("2026-12-14")).toEqual({ from: "2026-12-14", to: "2026-12-20" });
  });
});

describe("shiftWeek and recentWeekStarts", () => {
  it("moves by whole weeks", () => {
    expect(shiftWeek("2026-12-14", -1)).toBe("2026-12-07");
    expect(shiftWeek("2026-12-14", 2)).toBe("2026-12-28");
  });

  it("returns the last twelve week starts, oldest first, ending with this week", () => {
    const weeks = recentWeekStarts("2026-12-20", 12);
    expect(weeks).toHaveLength(12);
    expect(weeks[11]).toBe("2026-12-14");
    expect(weeks[0]).toBe("2026-09-28");
  });
});

describe("labels", () => {
  it("formats day, month and week ranges", () => {
    expect(formatDayMonth("2026-12-20")).toBe("20 Dec");
    expect(formatLongDate("2026-12-20")).toBe("Sunday 20 December 2026");
    expect(formatWeekRange("2026-12-14")).toBe("14 to 20 Dec");
    expect(formatWeekRange("2026-12-28")).toBe("28 Dec to 3 Jan");
  });
});

describe("inRange", () => {
  it("includes both ends", () => {
    const range = { from: "2026-12-14", to: "2026-12-20" };
    expect(inRange("2026-12-14", range)).toBe(true);
    expect(inRange("2026-12-20", range)).toBe(true);
    expect(inRange("2026-12-21", range)).toBe(false);
    expect(inRange("2026-12-13", range)).toBe(false);
  });
});
