import { describe, expect, it } from "vitest";
import { COLLAPSE_WINDOW_MS, findCollapsible, notificationIdAt, type StoredNotification } from "./collapse";

const NOW = 10_000_000;
const note = (overrides: Partial<StoredNotification>): StoredNotification => ({ kind: "message", link: "/app/messages/", createdAt: NOW - 1000, ...overrides });

describe("findCollapsible", () => {
  it("finds an unread notification of the same kind and link, within five minutes", () => {
    const found = findCollapsible({ a: note({}) }, { kind: "message", link: "/app/messages/", now: NOW });
    expect(found?.id).toBe("a");
  });

  it("does not find one older than the window, measured from its creation", () => {
    const records = { old: note({ createdAt: NOW - COLLAPSE_WINDOW_MS }) };
    expect(findCollapsible(records, { kind: "message", link: "/app/messages/", now: NOW })).toBeUndefined();
  });

  it("does not find a read notification", () => {
    expect(findCollapsible({ r: note({ readAt: NOW - 10 }) }, { kind: "message", link: "/app/messages/", now: NOW })).toBeUndefined();
  });

  it("does not find another kind, or another link (another conversation or run)", () => {
    const records = { c: note({ kind: "comment" }), d: note({ link: "/app/log/?l=2026-12-18_x" }) };
    expect(findCollapsible(records, { kind: "message", link: "/app/messages/", now: NOW })).toBeUndefined();
  });

  it("picks the newest when several qualify", () => {
    const records = { older: note({ createdAt: NOW - 3000 }), newer: note({ createdAt: NOW - 500 }) };
    expect(findCollapsible(records, { kind: "message", link: "/app/messages/", now: NOW })?.id).toBe("newer");
  });

  it("does not look at a notification from the future", () => {
    expect(findCollapsible({ f: note({ createdAt: NOW + 5 }) }, { kind: "message", link: "/app/messages/", now: NOW })).toBeUndefined();
  });
});

describe("notificationIdAt", () => {
  it("sorts by time, so the newest keys come last", () => {
    const earlier = notificationIdAt(1_000, "zzz");
    const later = notificationIdAt(2_000, "aaa");
    expect([later, earlier].sort()).toEqual([earlier, later]);
  });
});
