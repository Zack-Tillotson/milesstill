import { describe, expect, it } from "vitest";
import type { RunLog } from "./records";
import { dayNotesFor, feelingByDate, notesFormOf, notesFromForm, validateNotes, type DayNotes } from "./notes";

const log = (date: string, extra: Partial<RunLog> = {}): RunLog => ({
  id: `l-${date}`,
  athleteId: "a",
  date,
  source: "manual",
  distanceMetres: 5000,
  durationSeconds: 1800,
  createdAt: 1,
  updatedAt: 1,
  ...extra,
});

describe("notesFromForm", () => {
  it("keeps a feeling alone, a comment alone, or both, trimming the comment", () => {
    expect(notesFromForm({ feeling: 6, comment: "  " })).toEqual({ feeling: 6 });
    expect(notesFromForm({ feeling: null, comment: " Rain all the way. " })).toEqual({ comment: "Rain all the way." });
    expect(notesFromForm({ feeling: 4, comment: "Heavy." })).toEqual({ feeling: 4, comment: "Heavy." });
  });

  it("is null when both are empty, so the day has no record", () => {
    expect(notesFromForm({ feeling: null, comment: "   " })).toBeNull();
  });

  it("round-trips through the form", () => {
    expect(notesFormOf({ feeling: 7, comment: "Good." })).toEqual({ feeling: 7, comment: "Good." });
    expect(notesFormOf(undefined)).toEqual({ feeling: null, comment: "" });
  });
});

describe("validateNotes", () => {
  it("refuses a comment over the limit", () => {
    expect(validateNotes({ feeling: null, comment: "x".repeat(2001) }).comment).toMatch(/under 2,000/);
    expect(validateNotes({ feeling: 3, comment: "x".repeat(2000) })).toEqual({});
  });
});

describe("dayNotesFor", () => {
  it("prefers the notes record over a feeling a log kept", () => {
    const notes = new Map<string, DayNotes>([["2027-01-04", { feeling: 8 }]]);
    expect(dayNotesFor("2027-01-04", notes, [log("2027-01-04", { feeling: 3 })]).feeling).toBe(8);
  });

  it("falls back to the log for a run logged before notes existed", () => {
    expect(dayNotesFor("2027-01-04", new Map(), [log("2027-01-04", { feeling: 3, comment: "Old note." })])).toEqual({ feeling: 3, comment: "Old note." });
  });

  it("is empty for a day with no notes and no log", () => {
    expect(dayNotesFor("2027-01-04", new Map(), [])).toEqual({});
  });
});

describe("feelingByDate", () => {
  it("counts a note before the run is imported, and each day once", () => {
    const notes = new Map<string, DayNotes>([["2027-01-05", { feeling: 6 }]]);
    const byDate = feelingByDate(notes, [log("2027-01-04", { feeling: 4 }), log("2027-01-04", { feeling: 9 })]);
    expect(byDate.get("2027-01-04")).toBe(4);
    expect(byDate.get("2027-01-05")).toBe(6);
  });

  it("lets the notes record override a feeling on the log", () => {
    const notes = new Map<string, DayNotes>([["2027-01-04", { feeling: 2 }]]);
    expect(feelingByDate(notes, [log("2027-01-04", { feeling: 9 })]).get("2027-01-04")).toBe(2);
  });
});
