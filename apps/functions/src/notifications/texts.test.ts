import { describe, expect, it } from "vitest";
import { displayNameFor, importNotice, planNotice, type NotificationDraft } from "./texts";

const all = (): NotificationDraft[] => [
  planNotice({ coachName: "Sam Rivera", planName: "Spring 10K" }),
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

  it("does not collapse a plan or an import", () => {
    expect(planNotice({ coachName: "Sam", planName: "Plan" })).toMatchObject({ kind: "plan", link: "/app/", collapsible: false });
    expect(importNotice({ count: 2 }).collapsible).toBe(false);
  });
});

describe("displayNameFor", () => {
  it("trims, collapses spaces, shortens, and falls back when empty", () => {
    expect(displayNameFor("  Alex   Chen \n", "Athlete")).toBe("Alex Chen");
    expect(displayNameFor("   ", "Athlete")).toBe("Athlete");
    expect(displayNameFor(undefined, "Athlete")).toBe("Athlete");
    expect(displayNameFor("x".repeat(150), "Athlete")).toHaveLength(100);
  });
});
