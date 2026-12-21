import { describe, expect, it } from "vitest";
import { dateKeyOfTimestamp, formatDateKey, formatLocalDateTime, formatWeekdayDateKey, toDateTimeLocalValue } from "./dates";

describe("date text", () => {
  it("formats a date key in words", () => {
    expect(formatDateKey("2027-10-27")).toBe("27 October 2027");
    expect(formatDateKey("2027-01-01")).toBe("1 January 2027");
  });

  it("adds the weekday", () => {
    // 27 October 2027 is a Wednesday.
    expect(formatWeekdayDateKey("2027-10-27")).toBe("Wednesday 27 October 2027");
  });

  it("reads the UTC day of a timestamp", () => {
    expect(dateKeyOfTimestamp(Date.UTC(2027, 9, 27))).toBe("2027-10-27");
  });
});

describe("local date and time", () => {
  it("formats a local time with the date", () => {
    expect(formatLocalDateTime(new Date(2027, 8, 26, 9, 5).getTime())).toBe("26 September 2027, 09:05");
  });

  it("writes the value a datetime-local input takes", () => {
    expect(toDateTimeLocalValue(new Date(2027, 8, 26, 10, 42).getTime())).toBe("2027-09-26T10:42");
  });
});
