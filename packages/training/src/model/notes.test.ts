import { describe, expect, it } from "vitest";
import type { RunLog } from "./records";
import { attachmentPath, type Attachment } from "@milesstill/media/model";
import { dayNotesFor, feelingByDate, hasNotes, notesFormOf, notesFromForm, validateNotes, type DayNotes, type NotesForm } from "./notes";

const photo = (id: string): Attachment => ({ id, path: attachmentPath("a", id), contentType: "image/jpeg", bytes: 1000, width: 800, height: 600 });
/** A form with no photos, unless given some. */
const form = (feeling: NotesForm["feeling"], comment: string, attachments: Attachment[] = []): NotesForm => ({ feeling, comment, attachments });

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
    expect(notesFromForm(form(6, "  "))).toEqual({ feeling: 6 });
    expect(notesFromForm(form(null, " Rain all the way. "))).toEqual({ comment: "Rain all the way." });
    expect(notesFromForm(form(4, "Heavy."))).toEqual({ feeling: 4, comment: "Heavy." });
  });

  it("is null when both are empty, so the day has no record", () => {
    expect(notesFromForm(form(null, "   "))).toBeNull();
  });

  it("round-trips through the form", () => {
    expect(notesFormOf({ feeling: 7, comment: "Good." })).toEqual(form(7, "Good."));
    expect(notesFormOf(undefined)).toEqual(form(null, ""));
  });
});

describe("validateNotes", () => {
  it("refuses a comment over the limit", () => {
    expect(validateNotes(form(null, "x".repeat(2001))).comment).toMatch(/under 2,000/);
    expect(validateNotes(form(3, "x".repeat(2000)))).toEqual({});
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

describe("photos in the notes", () => {
  it("keeps photos alone as a note, and with text", () => {
    expect(notesFromForm(form(null, "", [photo("p1")]))).toEqual({ attachments: [photo("p1")] });
    expect(notesFromForm(form(5, " Sore. ", [photo("p1"), photo("p2")]))).toEqual({ feeling: 5, comment: "Sore.", attachments: [photo("p1"), photo("p2")] });
  });

  it("is empty only when there is no feeling, no comment and no photo", () => {
    expect(hasNotes({})).toBe(false);
    expect(hasNotes(undefined)).toBe(false);
    expect(hasNotes({ attachments: [] })).toBe(false);
    expect(hasNotes({ attachments: [photo("p1")] })).toBe(true);
    expect(hasNotes({ comment: "x" })).toBe(true);
  });

  it("round-trips through the form without sharing the list", () => {
    const notes: DayNotes = { feeling: 3, attachments: [photo("p1")] };
    const formed = notesFormOf(notes);
    expect(formed.attachments).toEqual(notes.attachments);
    expect(formed.attachments).not.toBe(notes.attachments);
  });

  it("allows four photos and refuses five", () => {
    const four = ["a", "b", "c", "d"].map(photo);
    expect(validateNotes(form(null, "", four))).toEqual({});
    expect(validateNotes(form(null, "", [...four, photo("e")])).attachments).toMatch(/up to 4/);
  });

  it("shows the photos from the notes record, and never takes any from a log", () => {
    const stored = new Map<string, DayNotes>([["2027-01-04", { feeling: 6, attachments: [photo("p1")] }]]);
    expect(dayNotesFor("2027-01-04", stored, [log("2027-01-04", { feeling: 2 })])).toEqual({ feeling: 6, attachments: [photo("p1")] });
    expect(dayNotesFor("2027-01-04", new Map(), [log("2027-01-04", { feeling: 2 })])).not.toHaveProperty("attachments");
  });
});

