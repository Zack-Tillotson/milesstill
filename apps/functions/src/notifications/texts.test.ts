import { describe, expect, it } from "vitest";
import { importNotice, type NotificationDraft } from "./texts";

const all = (): NotificationDraft[] => [
  importNotice({ count: 1, date: "2026-12-18", logId: "l1" }),
  importNotice({ count: 3 }),
];

describe("notification texts", () => {
  it("never use an exclamation mark", () => {
    for (const draft of all()) {
      const texts = [draft.text, draft.collapsedText].filter(Boolean) as { title: string; body?: string }[];
      for (const text of texts) expect(`${text.title} ${text.body ?? ""}`).not.toContain("!");
    }
  });

  it("names a single imported run and links to it, and sends several to the week view", () => {
    expect(importNotice({ count: 1, date: "2026-12-18", logId: "l1" })).toMatchObject({ link: "/app/log/?l=2026-12-18_l1", text: { title: "One run was imported from Garmin" } });
    expect(importNotice({ count: 3 })).toMatchObject({ link: "/app/", text: { title: "3 runs were imported from Garmin" } });
  });

  it("does not collapse an import", () => {
    expect(importNotice({ count: 2 }).collapsible).toBe(false);
  });
});

