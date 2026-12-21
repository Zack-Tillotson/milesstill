import { describe, expect, it } from "vitest";
import { athleteCoachPath, coachProfilePath, logPath, notificationsPath } from "@milestill/firebase/paths";
import { seedAccount, testEnv, type TestEnv } from "../lib/testing";
import { findLogDate, handleCommentCreated, handleMessageCreated, notifyImported, notifyPlanAssigned } from "./handlers";

const NOW = Date.UTC(2026, 11, 20, 12);

function pair(env: TestEnv) {
  seedAccount(env, "coach", { roles: ["coach"], status: "active", displayName: "Sam Rivera" });
  seedAccount(env, "ath", { roles: ["athlete"], status: "active", displayName: "Alex Chen" });
  env.db.seed(athleteCoachPath("ath"), "coach");
}

const notesOf = (env: TestEnv, uid: string) => Object.values((env.db.value(notificationsPath(uid)) ?? {}) as Record<string, { title: string; link: string; kind: string }>);

describe("handleMessageCreated", () => {
  it("notifies the coach when the athlete writes, with a link to the athlete's page", async () => {
    const env = testEnv(NOW);
    pair(env);
    await handleMessageCreated({ athleteId: "ath" }, { senderId: "ath", sentAt: NOW }, env.deps);
    expect(notesOf(env, "coach")).toEqual([expect.objectContaining({ kind: "message", title: "Alex Chen sent you a message", link: "/app/coach/athlete/?a=ath" })]);
    expect(notesOf(env, "ath")).toEqual([]);
  });

  it("notifies the athlete when the coach writes", async () => {
    const env = testEnv(NOW);
    pair(env);
    await handleMessageCreated({ athleteId: "ath" }, { senderId: "coach", sentAt: NOW }, env.deps);
    expect(notesOf(env, "ath")).toEqual([expect.objectContaining({ title: "Sam Rivera sent you a message", link: "/app/messages/" })]);
  });

  it("writes nothing for an athlete with no coach", async () => {
    const env = testEnv(NOW);
    seedAccount(env, "ath", { roles: ["athlete"], status: "active" });
    await handleMessageCreated({ athleteId: "ath" }, { senderId: "ath", sentAt: NOW }, env.deps);
    expect(env.db.value(notificationsPath("coach"))).toBeNull();
  });

  it("writes nothing for a sender who is neither participant", async () => {
    const env = testEnv(NOW);
    pair(env);
    seedAccount(env, "other", { roles: ["athlete"], status: "active" });
    await handleMessageCreated({ athleteId: "ath" }, { senderId: "other", sentAt: NOW }, env.deps);
    expect(env.db.value(notificationsPath("ath"))).toBeNull();
    expect(env.db.value(notificationsPath("coach"))).toBeNull();
  });

  it("falls back to a plain name when the sender has no profile", async () => {
    const env = testEnv(NOW);
    seedAccount(env, "coach", { roles: ["coach"], status: "active", profile: false });
    seedAccount(env, "ath", { roles: ["athlete"], status: "active", profile: false });
    env.db.seed(athleteCoachPath("ath"), "coach");
    await handleMessageCreated({ athleteId: "ath" }, { senderId: "ath", sentAt: NOW }, env.deps);
    expect(notesOf(env, "coach")[0].title).toMatch(/sent you a message$/);
  });
});

describe("handleCommentCreated", () => {
  it("notifies the athlete of a coach's comment, linking to the run by its date", async () => {
    const env = testEnv(NOW);
    pair(env);
    env.db.seed(logPath("ath", "2026-12-18", "l1"), { id: "l1", athleteId: "ath", date: "2026-12-18", source: "manual", distanceMetres: 1, durationSeconds: 1, createdAt: 1, updatedAt: 1 });
    await handleCommentCreated({ athleteId: "ath", logId: "l1" }, { id: "c1", authorId: "coach", authorDisplayName: "Sam Rivera", createdAt: NOW }, env.deps);
    expect(notesOf(env, "ath")).toEqual([
      expect.objectContaining({ kind: "comment", title: "Sam Rivera commented on a run", link: "/app/log/?l=2026-12-18_l1" }),
    ]);
  });

  it("notifies the coach of the athlete's comment, linking to the athlete's page", async () => {
    const env = testEnv(NOW);
    pair(env);
    await handleCommentCreated({ athleteId: "ath", logId: "l1" }, { id: "c1", authorId: "ath", authorDisplayName: "Alex Chen", createdAt: NOW }, env.deps);
    expect(notesOf(env, "coach")).toEqual([expect.objectContaining({ title: "Alex Chen commented on a run", link: "/app/coach/athlete/?a=ath" })]);
  });

  it("links an athlete's notification to the home page when the run is not found", async () => {
    const env = testEnv(NOW);
    pair(env);
    await handleCommentCreated({ athleteId: "ath", logId: "missing" }, { id: "c1", authorId: "coach", authorDisplayName: "Sam Rivera", createdAt: NOW }, env.deps);
    expect(notesOf(env, "ath")[0].link).toBe("/app/");
  });

  it("does not notify the author", async () => {
    const env = testEnv(NOW);
    pair(env);
    await handleCommentCreated({ athleteId: "ath", logId: "l1" }, { id: "c1", authorId: "stranger", authorDisplayName: "X", createdAt: NOW }, env.deps);
    expect(env.db.value(notificationsPath("ath"))).toBeNull();
    expect(env.db.value(notificationsPath("coach"))).toBeNull();
  });
});

describe("notifyPlanAssigned", () => {
  it("tells the athlete the coach assigned a plan", async () => {
    const env = testEnv(NOW);
    pair(env);
    env.db.seed(coachProfilePath("coach"), { coachId: "coach", displayName: "Sam Rivera Coaching" });
    await notifyPlanAssigned(env.deps, { athleteId: "ath", coachId: "coach", planName: "Spring 10K" });
    expect(notesOf(env, "ath")).toEqual([expect.objectContaining({ kind: "plan", title: "Sam Rivera assigned a plan", link: "/app/" })]);
  });

  it("does not throw when the notification cannot be written", async () => {
    const env = testEnv(NOW);
    const broken = { ...env.deps, db: { ref: () => { throw new Error("database down"); } } } as never;
    await expect(notifyPlanAssigned(broken, { athleteId: "ath", coachId: "coach", planName: "Plan" })).resolves.toBeUndefined();
  });
});

describe("notifyImported", () => {
  it("writes nothing when no run was added", async () => {
    const env = testEnv(NOW);
    await notifyImported(env.deps, "ath", []);
    expect(env.db.value(notificationsPath("ath"))).toBeNull();
  });

  it("links one new run to it", async () => {
    const env = testEnv(NOW);
    await notifyImported(env.deps, "ath", [{ id: "l9", date: "2026-12-18" }]);
    expect(notesOf(env, "ath")).toEqual([expect.objectContaining({ kind: "import", link: "/app/log/?l=2026-12-18_l9" })]);
  });
});

describe("findLogDate", () => {
  it("finds the date a log id is under, and nothing for an unknown id", () => {
    const logs = { "2026-12-18": { a: {}, b: {} }, "2026-12-19": { c: {} } };
    expect(findLogDate(logs, "c")).toBe("2026-12-19");
    expect(findLogDate(logs, "zzz")).toBeUndefined();
    expect(findLogDate(null, "a")).toBeUndefined();
  });
});
