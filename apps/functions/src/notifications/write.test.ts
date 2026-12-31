import { describe, expect, it } from "vitest";
import { notificationsPath } from "@milesstill/firebase/paths";
import { testEnv, type TestEnv } from "../lib/testing";
import { writeNotification } from "./write";
import { planNotice, type NotificationDraft } from "./texts";

/** A notification that collapses with the next one of its kind and link. */
const collapsibleDraft = (senderName = "Sam Rivera"): NotificationDraft => ({
  kind: "import",
  link: "/app/",
  collapsible: true,
  text: { title: `${senderName} was imported` },
  collapsedText: { title: "New runs were imported", body: "Open them to read them." },
});

const NOW = Date.UTC(2026, 11, 20, 12);
const MINUTE = 60_000;

function list(env: TestEnv, uid: string): Array<{ id: string; title: string; body?: string; link?: string; createdAt: number; readAt?: number }> {
  return Object.values((env.db.value(notificationsPath(uid)) ?? {}) as Record<string, never>);
}

describe("writeNotification", () => {
  it("adds a notification with no readAt, keyed so the newest sorts last", async () => {
    const env = testEnv(NOW);
    const outcome = await writeNotification(env.deps, "ath", planNotice({ coachName: "Sam Rivera", planName: "Spring 10K" }));
    expect(outcome).toBe("created");
    const [record] = list(env, "ath");
    expect(record).toEqual({
      id: expect.any(String),
      kind: "plan",
      title: "Sam Rivera assigned a plan",
      body: "Spring 10K is now in your week view.",
      link: "/app/",
      createdAt: NOW,
    });
    expect(record).not.toHaveProperty("readAt");
  });

  it("updates an unread notification of the same conversation within five minutes, instead of adding one", async () => {
    const env = testEnv(NOW);
    await writeNotification(env.deps, "ath", collapsibleDraft());
    env.setNow(NOW + 2 * MINUTE);
    const outcome = await writeNotification(env.deps, "ath", collapsibleDraft());

    expect(outcome).toBe("collapsed");
    const records = list(env, "ath");
    expect(records).toHaveLength(1);
    expect(records[0]).toMatchObject({ title: "New runs were imported", body: "Open them to read them.", createdAt: NOW });
  });

  it("adds a new notification once the five minutes have passed", async () => {
    const env = testEnv(NOW);
    await writeNotification(env.deps, "ath", collapsibleDraft());
    env.setNow(NOW + 5 * MINUTE);
    const outcome = await writeNotification(env.deps, "ath", collapsibleDraft());
    expect(outcome).toBe("created");
    expect(list(env, "ath")).toHaveLength(2);
  });

  it("adds a new notification when the earlier one has been read", async () => {
    const env = testEnv(NOW);
    await writeNotification(env.deps, "ath", collapsibleDraft());
    const [first] = list(env, "ath");
    env.db.seed(`notifications/ath/${first.id}/readAt`, NOW);
    env.setNow(NOW + MINUTE);
    expect(await writeNotification(env.deps, "ath", collapsibleDraft())).toBe("created");
  });

});
