import { describe, expect, it } from "vitest";
import { commentNotice, displayNameFor, importNotice, messageNotice, planNotice, type NotificationDraft } from "./texts";

const all = (): NotificationDraft[] => [
  messageNotice({ toCoach: true, athleteId: "ath", senderName: "Alex Chen" }),
  messageNotice({ toCoach: false, athleteId: "ath", senderName: "Sam Rivera" }),
  commentNotice({ toCoach: true, athleteId: "ath", logId: "l1", date: "2026-12-18", authorName: "Alex Chen" }),
  commentNotice({ toCoach: false, athleteId: "ath", logId: "l1", date: "2026-12-18", authorName: "Sam Rivera" }),
  commentNotice({ toCoach: false, athleteId: "ath", logId: "l1", authorName: "Sam Rivera" }),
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

  it("send a message to the athlete to their messages", () => {
    expect(messageNotice({ toCoach: false, athleteId: "ath", senderName: "Sam Rivera" })).toMatchObject({
      kind: "message",
      link: "/app/messages/",
      collapsible: true,
      text: { title: "Sam Rivera sent you a message" },
      collapsedText: { title: "New messages from Sam Rivera" },
    });
  });

  it("send a message to the coach to the athlete's page", () => {
    expect(messageNotice({ toCoach: true, athleteId: "ath", senderName: "Alex Chen" }).link).toBe("/app/coach/athlete/?a=ath");
  });

  it("link a comment to its run for the athlete, and to the athlete's page for the coach", () => {
    expect(commentNotice({ toCoach: false, athleteId: "ath", logId: "l1", date: "2026-12-18", authorName: "Sam" }).link).toBe("/app/log/?l=2026-12-18_l1");
    expect(commentNotice({ toCoach: true, athleteId: "ath", logId: "l1", date: "2026-12-18", authorName: "Alex" }).link).toBe("/app/coach/athlete/?a=ath");
  });

  it("falls back to the home page for an athlete when the run's date is not known, and does not collapse there", () => {
    expect(commentNotice({ toCoach: false, athleteId: "ath", logId: "l1", authorName: "Sam" })).toMatchObject({ link: "/app/", collapsible: false });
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
