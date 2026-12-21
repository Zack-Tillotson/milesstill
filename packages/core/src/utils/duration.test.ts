import { describe, expect, it } from "vitest";
import { formatClock, parseDuration } from "./duration";

describe("parseDuration", () => {
  it("parses m:ss and mm:ss", () => {
    expect(parseDuration("5:02")).toBe(302);
    expect(parseDuration("47:10")).toBe(2830);
  });
  it("parses h:mm:ss", () => {
    expect(parseDuration("1:33:07")).toBe(5587);
    expect(parseDuration("0:00:30")).toBe(30);
  });
  it("accepts surrounding spaces", () => {
    expect(parseDuration("  47:10 ")).toBe(2830);
  });
  it("rejects seconds of 60 or more", () => {
    expect(parseDuration("5:60")).toBeNull();
    expect(parseDuration("1:02:75")).toBeNull();
  });
  it("rejects minutes of 60 or more after an hour", () => {
    expect(parseDuration("1:60:00")).toBeNull();
  });
  it("rejects anything that is not digits and colons", () => {
    for (const text of ["", "47", "47.10", "4a:10", "-5:00", "1:2:3:4", "::", "47 10"]) {
      expect(parseDuration(text), text).toBeNull();
    }
  });
});

describe("formatClock", () => {
  it("formats as m:ss under an hour and h:mm:ss from an hour", () => {
    expect(formatClock(302)).toBe("5:02");
    expect(formatClock(3764)).toBe("1:02:44");
  });
  it("round-trips with parseDuration", () => {
    for (const seconds of [0, 59, 600, 3599, 3600, 5587]) {
      expect(parseDuration(formatClock(seconds))).toBe(seconds);
    }
  });
});
