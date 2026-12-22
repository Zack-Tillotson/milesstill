import { describe, expect, it } from "vitest";
import { attachmentPath, attachmentsToRecord, type Attachment } from "@milesstill/media/model";
import { notesRecord, toNotes } from "./mapping";

const photo = (id: string, extra: Partial<Attachment> = {}): Attachment => ({ id, path: attachmentPath("ath1", id), contentType: "image/jpeg", bytes: 1000, width: 800, height: 600, ...extra });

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

describe("toNotes with photos", () => {
  it("reads the photos on a day, in order", () => {
    const stored = attachmentsToRecord([photo("b"), photo("a", { alt: "My knee" })]);
    const notes = toNotes({ "2027-01-04": { attachments: stored, updatedAt: 1 } });
    expect(notes.get("2027-01-04")?.attachments?.map((a) => a.id)).toEqual(["b", "a"]);
    expect(notes.get("2027-01-04")?.attachments?.[1].alt).toBe("My knee");
  });

  it("keeps a day that is only photos, and drops a photo that is not valid", () => {
    const stored = { ...attachmentsToRecord([photo("ok")]), "1": { id: "bad", path: "photos/ath1/other", contentType: "image/png", bytes: 1, width: 1, height: 1 } };
    expect(toNotes({ "2027-01-04": { attachments: stored, updatedAt: 1 } }).get("2027-01-04")?.attachments).toHaveLength(1);
    expect(toNotes({ "2027-01-04": { attachments: { "0": 5 }, updatedAt: 1 } }).size).toBe(0);
  });
});

describe("notesRecord", () => {
  it("stores the notes with when they were saved", () => {
    expect(notesRecord({ feeling: 6, comment: "Heavy." }, 99)).toEqual({ feeling: 6, comment: "Heavy.", updatedAt: 99 });
  });

  it("stores photos as a map by id, and nothing for none", () => {
    const record = notesRecord({ attachments: [photo("a"), photo("b")] }, 1);
    expect(Object.keys(record.attachments as object)).toEqual(["0", "1"]);
    expect(notesRecord({ feeling: 3, attachments: [] }, 1)).not.toHaveProperty("attachments");
  });
});

