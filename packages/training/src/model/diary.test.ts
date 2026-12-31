import { describe, expect, it } from "vitest";
import { attachmentPath, type Attachment } from "@milesstill/media/model";
import { DIARY_EXCERPT_LENGTH, diaryRowsFor, excerptOf } from "./diary";
import type { DayNotes } from "./notes";

const photo = (id: string): Attachment => ({ id, path: attachmentPath("a", id), contentType: "image/jpeg", bytes: 1000, width: 800, height: 600 });

describe("diaryRowsFor", () => {
  it("lists the days that have an entry, newest first, and leaves out the rest", () => {
    const entries = new Map<string, DayNotes>([
      ["2027-01-04", { feeling: 5 }],
      ["2027-01-06", { comment: "Rain all the way." }],
      ["2027-01-05", {}],
    ]);
    expect(diaryRowsFor(entries).map((row) => row.date)).toEqual(["2027-01-06", "2027-01-04"]);
  });

  it("gives each row its feeling, the start of its comment, and its photo count", () => {
    const [row] = diaryRowsFor(new Map([["2027-01-04", { feeling: 6, comment: "Heavy legs.", attachments: [photo("a"), photo("b")] }]]));
    expect(row).toEqual({ date: "2027-01-04", feeling: 6, excerpt: "Heavy legs.", photos: 2 });
  });

  it("uses null for a missing feeling and an empty excerpt for a photo-only entry", () => {
    const [row] = diaryRowsFor(new Map([["2027-01-04", { attachments: [photo("a")] }]]));
    expect(row).toEqual({ date: "2027-01-04", feeling: null, excerpt: "", photos: 1 });
  });
});

describe("excerptOf", () => {
  it("flattens the line breaks and the spacing of a comment", () => {
    expect(excerptOf("  Legs\n\nfelt   heavy. ")).toBe("Legs felt heavy.");
  });

  it("cuts a long comment with an ellipsis, and keeps it at the excerpt length", () => {
    const cut = excerptOf("x".repeat(DIARY_EXCERPT_LENGTH + 20));
    expect(cut).toHaveLength(DIARY_EXCERPT_LENGTH);
    expect(cut.endsWith("…")).toBe(true);
  });

  it("leaves a comment at the length alone", () => {
    expect(excerptOf("y".repeat(DIARY_EXCERPT_LENGTH))).toBe("y".repeat(DIARY_EXCERPT_LENGTH));
  });
});
