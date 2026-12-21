import { describe, expect, it } from "vitest";
import { NOTE_MAX, REASON_MAX, validateNote, validateReason } from "./validation";

describe("validateReason", () => {
  it("accepts one character", () => {
    expect(validateReason("a")).toBeNull();
  });
  it("refuses an empty or blank reason", () => {
    expect(validateReason("")).not.toBeNull();
    expect(validateReason("   \n ")).not.toBeNull();
  });
  it("counts the trimmed length", () => {
    expect(validateReason(`  ${"x".repeat(REASON_MAX)}  `)).toBeNull();
  });
  it("accepts exactly 1,000 characters and refuses 1,001", () => {
    expect(validateReason("x".repeat(REASON_MAX))).toBeNull();
    expect(validateReason("x".repeat(REASON_MAX + 1))).toMatch(/1,000/);
  });
});

describe("validateNote", () => {
  it("accepts an empty note, since a note is optional", () => {
    expect(validateNote("")).toBeNull();
  });
  it("accepts up to 500 characters and refuses more", () => {
    expect(validateNote("x".repeat(NOTE_MAX))).toBeNull();
    expect(validateNote("x".repeat(NOTE_MAX + 1))).not.toBeNull();
  });
});
