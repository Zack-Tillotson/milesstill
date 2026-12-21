import { describe, expect, it } from "vitest";
import { toNotes } from "./mapping";

describe("toNotes", () => {
  it("reads each day's feeling and comment, keyed by date", () => {
    const notes = toNotes({ "2027-01-04": { feeling: 6, comment: "Heavy legs.", updatedAt: 1 }, "2027-01-05": { comment: "Rain.", updatedAt: 2 } });
    expect(notes.get("2027-01-04")).toEqual({ feeling: 6, comment: "Heavy legs." });
    expect(notes.get("2027-01-05")).toEqual({ comment: "Rain." });
  });

  it("leaves out a feeling that is not 1 to 10, and a comment that is not text", () => {
    const notes = toNotes({ "2027-01-04": { feeling: 11, comment: 5, updatedAt: 1 } });
    expect(notes.has("2027-01-04")).toBe(false);
  });

  it("leaves out a key that is not a date, and a value that is not an object", () => {
    expect(toNotes({ yesterday: { feeling: 6 }, "2027-01-04": "nope" }).size).toBe(0);
  });

  it("is empty for no data", () => {
    expect(toNotes(null).size).toBe(0);
  });
});
