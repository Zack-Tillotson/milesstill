import { describe, expect, it } from "vitest";
import { athleteCoachPath, coachProfilePath, logPath, notificationsPath } from "@milesstill/firebase/paths";
import { seedAccount, testEnv, type TestEnv } from "../lib/testing";
import { findLogDate, handleCommentCreated, handleInjuryUpdateCreated, handleMessageCreated, handleNoteWritten, notifyImported, notifyPlanAssigned } from "./handlers";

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

describe("handleInjuryUpdateCreated", () => {
  it("tells the coach an injury was reported, with a link to the athlete's Health tab, and never what the note says", async () => {
    const env = testEnv(NOW);
    pair(env);
    await handleInjuryUpdateCreated({ athleteId: "ath" }, { kind: "reported", note: "Sharp pain, secret detail." }, env.deps);
    const [note] = notesOf(env, "coach");
    expect(note).toMatchObject({ kind: "injury", title: "Alex Chen reported an injury", link: "/app/coach/athlete/?a=ath&t=health" });
    expect(JSON.stringify(env.db.value(notificationsPath("coach")))).not.toContain("secret detail");
    expect(notesOf(env, "ath")).toEqual([]);
  });

  it("says what changed: an update, and a healed injury", async () => {
    const env = testEnv(NOW);
    pair(env);
    await handleInjuryUpdateCreated({ athleteId: "ath" }, { kind: "healed" }, env.deps);
    expect(notesOf(env, "coach")[0].title).toBe("Alex Chen marked an injury as healed");
    const second = testEnv(NOW);
    pair(second);
    await handleInjuryUpdateCreated({ athleteId: "ath" }, { kind: "update" }, second.deps);
    expect(notesOf(second, "coach")[0].title).toBe("Alex Chen updated an injury");
  });

  it("collapses several updates in a few minutes into one notice", async () => {
    const env = testEnv(NOW);
    pair(env);
    await handleInjuryUpdateCreated({ athleteId: "ath" }, { kind: "reported" }, env.deps);
    env.advance(60_000);
    await handleInjuryUpdateCreated({ athleteId: "ath" }, { kind: "update" }, env.deps);
    expect(notesOf(env, "coach")).toEqual([expect.objectContaining({ title: "New injury updates from Alex Chen" })]);
  });

  it("writes nothing for an athlete with no coach, or an entry that is not an injury update", async () => {
    const env = testEnv(NOW);
    seedAccount(env, "ath", { roles: ["athlete"], status: "active" });
    await handleInjuryUpdateCreated({ athleteId: "ath" }, { kind: "reported" }, env.deps);
    expect(env.db.value(notificationsPath("coach"))).toBeNull();
    pair(env);
    await handleInjuryUpdateCreated({ athleteId: "ath" }, { kind: "edited" }, env.deps);
    await handleInjuryUpdateCreated({ athleteId: "ath" }, null, env.deps);
    expect(env.db.value(notificationsPath("coach"))).toBeNull();
  });
});

describe("handleNoteWritten", () => {
  it("tells the coach when the athlete writes a note, with a link to the Health tab", async () => {
    const env = testEnv(NOW);
    pair(env);
    await handleNoteWritten({ athleteId: "ath" }, null, { feeling: 5, comment: "Heavy legs.", updatedAt: 1 } as never, env.deps);
    expect(notesOf(env, "coach")).toEqual([expect.objectContaining({ kind: "note", title: "Alex Chen added a note", link: "/app/coach/athlete/?a=ath&t=health" })]);
  });

  it("tells the coach about a note that is only photos", async () => {
    const env = testEnv(NOW);
    pair(env);
    await handleNoteWritten({ athleteId: "ath" }, null, { attachments: { "0": { id: "p1" } } }, env.deps);
    expect(notesOf(env, "coach")).toHaveLength(1);
  });

  it("tells nobody about a note that was cleared, or saved without changing", async () => {
    const env = testEnv(NOW);
    pair(env);
    const note = { feeling: 5, comment: "Heavy legs." };
    await handleNoteWritten({ athleteId: "ath" }, note, null, env.deps);
    await handleNoteWritten({ athleteId: "ath" }, note, { ...note, updatedAt: 99 } as never, env.deps);
    expect(env.db.value(notificationsPath("coach"))).toBeNull();
  });

  it("tells the coach again when the note changes, collapsing the notices that come close together", async () => {
    const env = testEnv(NOW);
    pair(env);
    await handleNoteWritten({ athleteId: "ath" }, null, { comment: "Heavy." }, env.deps);
    env.advance(30_000);
    await handleNoteWritten({ athleteId: "ath" }, { comment: "Heavy." }, { comment: "Heavy. Better by the end." }, env.deps);
    expect(notesOf(env, "coach")).toEqual([expect.objectContaining({ title: "New notes from Alex Chen" })]);
  });

  it("writes nothing for an athlete with no coach", async () => {
    const env = testEnv(NOW);
    seedAccount(env, "ath", { roles: ["athlete"], status: "active" });
    await handleNoteWritten({ athleteId: "ath" }, null, { comment: "Hi." }, env.deps);
    expect(env.db.value(notificationsPath("coach"))).toBeNull();
  });
});

