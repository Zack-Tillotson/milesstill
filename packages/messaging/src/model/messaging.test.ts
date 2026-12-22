import { describe, expect, it } from "vitest";
import { countUnread, bellItems, sortNewestFirst, visibleNotifications, BELL_LIST_LIMIT } from "./notifications";
import { dayHeading, dayKeyOf, groupMessagesByDay, stampText, clockTime, isoTime } from "./days";
import { checkComment, checkCommentText, checkMessageText, charactersLeft, checkText, normaliseText } from "./text";
import { messageRecord, metaAfterMessage, isOwnMessage, MESSAGE_LIMIT } from "./conversation";
import { attachmentPath, type Attachment } from "@milesstill/media/model";
import { COMMENT_MAX_LENGTH, MESSAGE_MAX_LENGTH, type Message } from "./records";

// Local-time constructors, so the tests read the same in any time zone.
const local = (y: number, m: number, d: number, h = 0, min = 0) => new Date(y, m - 1, d, h, min).getTime();

function msg(id: string, sentAt: number, senderId = "a"): Message {
  return { id, senderId, text: id, sentAt };
}

describe("message and comment text", () => {
  it("trims the text and accepts it within the limit", () => {
    expect(checkMessageText("  Easy week  ")).toEqual({ ok: true, text: "Easy week" });
    expect(checkMessageText("x".repeat(MESSAGE_MAX_LENGTH)).ok).toBe(true);
  });

  it("refuses blank text and text over the limit", () => {
    expect(checkMessageText(" \n\t ")).toEqual({ ok: false, reason: "empty" });
    expect(checkMessageText("x".repeat(MESSAGE_MAX_LENGTH + 1))).toEqual({ ok: false, reason: "too-long" });
  });

  it("counts the trimmed text, so spaces at the ends do not use the limit", () => {
    const padded = `   ${"x".repeat(MESSAGE_MAX_LENGTH)}   `;
    expect(charactersLeft(padded, MESSAGE_MAX_LENGTH)).toBe(0);
    expect(normaliseText(padded)).toHaveLength(MESSAGE_MAX_LENGTH);
  });

  it("uses the comment limit for comments", () => {
    expect(checkCommentText("x".repeat(COMMENT_MAX_LENGTH)).ok).toBe(true);
    expect(checkCommentText("x".repeat(COMMENT_MAX_LENGTH + 1))).toEqual({ ok: false, reason: "too-long" });
  });

  it("reports characters left, negative when over", () => {
    expect(charactersLeft("abc", 10)).toBe(7);
    expect(charactersLeft("x".repeat(12), 10)).toBe(-2);
  });

  it("takes an explicit limit", () => {
    expect(checkText("hello", 4)).toEqual({ ok: false, reason: "too-long" });
    expect(checkText("hi", 4)).toEqual({ ok: true, text: "hi" });
  });
});

describe("day grouping", () => {
  it("groups messages by their calendar day, oldest day first", () => {
    const days = groupMessagesByDay([
      msg("b", local(2026, 12, 19, 8)),
      msg("c", local(2026, 12, 20, 9)),
      msg("a", local(2026, 12, 19, 7)),
      msg("d", local(2026, 12, 20, 22)),
    ]);
    expect(days.map((d) => d.key)).toEqual(["2026-12-19", "2026-12-20"]);
    expect(days[0].messages.map((m) => m.id)).toEqual(["a", "b"]);
    expect(days[1].messages.map((m) => m.id)).toEqual(["c", "d"]);
  });

  it("returns no days for no messages", () => {
    expect(groupMessagesByDay([])).toEqual([]);
  });

  it("does not mutate its input", () => {
    const input = [msg("b", 2000), msg("a", 1000)];
    groupMessagesByDay(input);
    expect(input.map((m) => m.id)).toEqual(["b", "a"]);
  });

  it("keys a time by its local calendar day", () => {
    expect(dayKeyOf(local(2026, 1, 5, 23, 59))).toBe("2026-01-05");
  });
});

describe("day headings", () => {
  const today = "2026-12-20";

  it("says Today and Yesterday for the two most recent days", () => {
    expect(dayHeading("2026-12-20", today)).toBe("Today");
    expect(dayHeading("2026-12-19", today)).toBe("Yesterday");
  });

  it("names earlier days with weekday, day and month in English", () => {
    // 14 December 2026 is a Monday.
    expect(dayHeading("2026-12-14", today)).toBe("Mon 14 Dec");
  });

  it("crosses month and year boundaries", () => {
    expect(dayHeading("2026-12-31", "2027-01-01")).toBe("Yesterday");
    expect(dayHeading("2026-12-30", "2027-01-01")).toBe("Wed 30 Dec");
  });
});

describe("time labels", () => {
  it("shows the clock time, 24-hour and padded", () => {
    expect(clockTime(local(2026, 12, 20, 7, 5))).toBe("07:05");
    expect(clockTime(local(2026, 12, 20, 18, 40))).toBe("18:40");
  });

  it("shows only the time for today, and the day as well for earlier days", () => {
    expect(stampText(local(2026, 12, 20, 9, 30), "2026-12-20")).toBe("09:30");
    expect(stampText(local(2026, 12, 18, 9, 30), "2026-12-20")).toBe("Fri 18 Dec, 09:30");
  });

  it("gives an ISO string for the time element", () => {
    expect(isoTime(0)).toBe("1970-01-01T00:00:00.000Z");
  });
});

describe("conversation records", () => {
  it("builds the message record", () => {
    expect(messageRecord({ id: "m1", senderId: "a", text: "Hi", sentAt: 5 })).toEqual({
      id: "m1",
      senderId: "a",
      text: "Hi",
      sentAt: 5,
    });
  });

  it("builds the meta the same write carries, naming the last sender and time", () => {
    expect(metaAfterMessage({ athleteId: "ath", coachId: "coach" }, "coach", 42)).toEqual({
      athleteId: "ath",
      coachId: "coach",
      lastMessageAt: 42,
      lastMessageBy: "coach",
    });
  });

  it("tells the viewer's own messages from the other person's", () => {
    expect(isOwnMessage({ senderId: "ath" }, "ath")).toBe(true);
    expect(isOwnMessage({ senderId: "coach" }, "ath")).toBe(false);
  });

  it("loads the newest 200 messages", () => {
    expect(MESSAGE_LIMIT).toBe(200);
  });
});

describe("notifications", () => {
  const n = (id: string, createdAt: number, readAt?: number, dismissedAt?: number) => ({ id, createdAt, readAt, dismissedAt });

  it("counts only unread notifications", () => {
    expect(countUnread([n("a", 1), n("b", 2, 5), n("c", 3)])).toBe(2);
    expect(countUnread([])).toBe(0);
  });

  it("leaves dismissed notifications out of the count and the bell, but keeps them in the list", () => {
    const all = [n("a", 1), n("b", 2, 5, 6), n("c", 3, 4), n("d", 4, 5, 6)];
    expect(countUnread(all)).toBe(1);
    expect(bellItems(all).map((x) => x.id)).toEqual(["c", "a"]);
    expect(visibleNotifications(all).map((x) => x.id)).toEqual(["a", "c"]);
    expect(all).toHaveLength(4);
  });

  it("sorts newest first without mutating the input", () => {
    const input = [n("a", 1), n("c", 3), n("b", 2)];
    expect(sortNewestFirst(input).map((x) => x.id)).toEqual(["c", "b", "a"]);
    expect(input.map((x) => x.id)).toEqual(["a", "c", "b"]);
  });

  it("lists the newest items up to the bell limit", () => {
    const many = Array.from({ length: BELL_LIST_LIMIT + 5 }, (_, i) => n(`n${i}`, i));
    const items = bellItems(many);
    expect(items).toHaveLength(BELL_LIST_LIMIT);
    expect(items[0].id).toBe(`n${BELL_LIST_LIMIT + 4}`);
  });
});

describe("checkComment: text, photos, or both", () => {
  const photo = (id: string): Attachment => ({ id, path: attachmentPath("ath", id), contentType: "image/jpeg", bytes: 1000, width: 1, height: 1 });

  it("accepts text alone, photos alone, or both, trimming the text", () => {
    expect(checkComment(" Good pace. ")).toEqual({ ok: true, text: "Good pace." });
    expect(checkComment("   ", [photo("p1")])).toEqual({ ok: true, text: "" });
    expect(checkComment("Look at the heel.", [photo("p1")])).toEqual({ ok: true, text: "Look at the heel." });
  });

  it("refuses a comment with neither, text over the limit, and more than four photos", () => {
    expect(checkComment("  ", [])).toEqual({ ok: false, reason: "empty" });
    expect(checkComment("x".repeat(COMMENT_MAX_LENGTH + 1), [photo("p1")])).toEqual({ ok: false, reason: "too-long" });
    expect(checkComment("ok", ["a", "b", "c", "d", "e"].map(photo))).toEqual({ ok: false, reason: "too-long" });
  });
});

