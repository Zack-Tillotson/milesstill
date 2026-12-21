import { describe, expect, it } from "vitest";
import { addDays, dateKeyOf, isDateKey } from "./dateKey";

describe("isDateKey", () => {
  it("accepts real calendar dates", () => {
    expect(isDateKey("2026-12-20")).toBe(true);
    expect(isDateKey("2028-02-29")).toBe(true);
  });

  it("rejects dates that do not exist", () => {
    expect(isDateKey("2026-02-30")).toBe(false);
    expect(isDateKey("2027-02-29")).toBe(false);
    expect(isDateKey("2026-13-01")).toBe(false);
  });

  it("rejects other shapes and other types", () => {
    expect(isDateKey("2026-1-5")).toBe(false);
    expect(isDateKey("2026-12-20T10:00:00Z")).toBe(false);
    expect(isDateKey(20261220)).toBe(false);
    expect(isDateKey(null)).toBe(false);
  });
});

describe("dateKeyOf", () => {
  it("uses the calendar day of the local date, zero padded", () => {
    expect(dateKeyOf(new Date(2026, 0, 5, 23, 59))).toBe("2026-01-05");
  });
});

describe("addDays", () => {
  it("moves across month and year ends", () => {
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
    expect(addDays("2026-03-01", -1)).toBe("2026-02-28");
  });

  it("handles a leap day", () => {
    expect(addDays("2028-02-28", 1)).toBe("2028-02-29");
  });

  it("refuses a value that is not a date key", () => {
    expect(() => addDays("tomorrow", 1)).toThrow();
  });
});
