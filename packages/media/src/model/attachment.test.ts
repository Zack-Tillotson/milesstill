import { describe, expect, it } from "vitest";
import {
  ATTACHMENT_LIMITS,
  attachmentLabel,
  attachmentPath,
  attachmentsFromRecord,
  attachmentsToRecord,
  checkFile,
  fitWithin,
  isAttachment,
  parseAttachmentPath,
  slotsLeft,
  type Attachment,
} from "./attachment";

const photo = (id: string, overrides: Partial<Attachment> = {}): Attachment => ({
  id,
  path: attachmentPath("ath1", id),
  contentType: "image/jpeg",
  bytes: 1000,
  width: 800,
  height: 600,
  ...overrides,
});

describe("photo paths", () => {
  it("are photos/{author}/{id}, and read back", () => {
    expect(attachmentPath("ath1", "p-1")).toBe("photos/ath1/p-1");
    expect(parseAttachmentPath("photos/ath1/p-1")).toEqual({ authorUid: "ath1", id: "p-1" });
  });

  it("refuse anything that is not a photo path", () => {
    for (const path of ["photos/ath1", "photos/ath1/p-1/x", "docs/ath1/p-1", "photos//p-1", "photos/ath1/../x", "photos/a b/p-1", ""]) {
      expect(parseAttachmentPath(path), path).toBeNull();
    }
  });
});

describe("isAttachment", () => {
  it("accepts a well-formed attachment, with or without alt text", () => {
    expect(isAttachment(photo("p1"))).toBe(true);
    expect(isAttachment(photo("p1", { alt: "My left knee" }))).toBe(true);
  });

  it("refuses a path that is not the attachment's own, a bad type, or a bad size", () => {
    expect(isAttachment({ ...photo("p1"), path: attachmentPath("ath1", "other") })).toBe(false);
    expect(isAttachment({ ...photo("p1"), contentType: "image/svg+xml" })).toBe(false);
    expect(isAttachment({ ...photo("p1"), bytes: 0 })).toBe(false);
    expect(isAttachment({ ...photo("p1"), width: 1.5 })).toBe(false);
    expect(isAttachment({ ...photo("p1"), alt: "x".repeat(ATTACHMENT_LIMITS.maxAltLength + 1) })).toBe(false);
    expect(isAttachment(null)).toBe(false);
  });
});

describe("the stored shape", () => {
  it("round-trips, keeping the order", () => {
    const list = [photo("c"), photo("a", { alt: "A" }), photo("b")];
    expect(attachmentsFromRecord(attachmentsToRecord(list))).toEqual(list);
  });

  it("is a map by slot, 0 to 3, each slot holding the whole attachment", () => {
    const record = attachmentsToRecord([photo("p1"), photo("p2")]);
    expect(Object.keys(record)).toEqual(["0", "1"]);
    expect(record["0"]).toEqual(photo("p1"));
  });

  it("reads the slots in numeric order", () => {
    const stored = { "2": photo("c"), "0": photo("a"), "1": photo("b") };
    expect(attachmentsFromRecord(stored).map((a) => a.id)).toEqual(["a", "b", "c"]);
  });

  it("leaves out anything that is not a valid attachment, and reads nothing from a missing or odd value", () => {
    const stored = { "0": photo("ok"), "1": { id: "bad", path: "photos/x/y", contentType: "text/plain" }, "2": 5, name: photo("named") };
    expect(attachmentsFromRecord(stored).map((a) => a.id)).toEqual(["ok"]);
    expect(attachmentsFromRecord(undefined)).toEqual([]);
    expect(attachmentsFromRecord([photo("p1")])).toEqual([]);
  });
});

describe("limits", () => {
  it("checks a picked file", () => {
    expect(checkFile({ size: 1000, type: "image/jpeg" })).toEqual({ ok: true });
    expect(checkFile({ size: 1000, type: "application/pdf" })).toMatchObject({ ok: false, reason: "not-an-image" });
    expect(checkFile({ size: ATTACHMENT_LIMITS.maxInputBytes + 1, type: "image/png" })).toMatchObject({ ok: false, reason: "too-big" });
  });

  it("fits a photo inside the longest side, keeping its shape, and never enlarges it", () => {
    expect(fitWithin(4000, 3000)).toEqual({ width: 2048, height: 1536 });
    expect(fitWithin(3000, 4000)).toEqual({ width: 1536, height: 2048 });
    expect(fitWithin(800, 600)).toEqual({ width: 800, height: 600 });
    expect(fitWithin(20000, 10)).toEqual({ width: 2048, height: 1 });
  });

  it("counts the places left", () => {
    expect(slotsLeft(0)).toBe(4);
    expect(slotsLeft(3)).toBe(1);
    expect(slotsLeft(9)).toBe(0);
  });
});

describe("attachmentLabel", () => {
  it("uses the description when there is one, and otherwise says which photo it is", () => {
    expect(attachmentLabel({ alt: "My left knee" }, 0, 3)).toBe("My left knee");
    expect(attachmentLabel({}, 1, 3)).toBe("Photo 2 of 3");
    expect(attachmentLabel({}, 0, 1)).toBe("Photo");
    expect(attachmentLabel({ alt: "  " }, 0, 2)).toBe("Photo 1 of 2");
  });
});
