import { describe, expect, it } from "vitest";
import { athleteCoachPath, clientSummaryPath, conversationMessagesPath, injuryPath, logCommentPath, logPath, relationshipPath, workoutPath } from "@milesstill/firebase/paths";
import { testEnv, type TestEnv } from "../lib/testing";
import { refreshClientSummary, removeClientSummary } from "./refresh";
import { utcDateKey } from "./clientSummary";

const NOW = Date.UTC(2026, 11, 20, 12);
const DAY = 24 * 60 * 60 * 1000;

function withRelationship(env: TestEnv, status: "active" | "ended" = "active") {
  env.db.seed(athleteCoachPath("ath"), "coach");
  env.db.seed(relationshipPath("coach", "ath"), { coachId: "coach", athleteId: "ath", athleteDisplayName: "Alex Chen", status, startedAt: 1 });
}

describe("refreshClientSummary", () => {
  it("writes nothing when the athlete has no coach", async () => {
    const env = testEnv(NOW);
    expect(await refreshClientSummary(env.deps, "ath")).toBe("no-coach");
    expect(env.db.value(clientSummaryPath("coach", "ath"))).toBeNull();
  });

  it("writes nothing when the relationship is not active", async () => {
    const env = testEnv(NOW);
    withRelationship(env, "ended");
    expect(await refreshClientSummary(env.deps, "ath")).toBe("inactive");
    expect(env.db.value(clientSummaryPath("coach", "ath"))).toBeNull();
  });

  it("reads the window from the database and writes the coach's row", async () => {
    const env = testEnv(NOW);
    withRelationship(env);
    const today = utcDateKey(NOW);
    const yesterday = utcDateKey(NOW - DAY);
    const twoDaysAgo = utcDateKey(NOW - 2 * DAY);
    env.db.seed(workoutPath("ath", yesterday, "w1"), { id: "w1", planId: "p", athleteId: "ath", date: yesterday, title: "Easy", type: "easy" });
    env.db.seed(workoutPath("ath", twoDaysAgo, "w2"), { id: "w2", planId: "p", athleteId: "ath", date: twoDaysAgo, title: "Easy", type: "easy" });
    env.db.seed(logPath("ath", twoDaysAgo, "l2"), { id: "l2", athleteId: "ath", date: twoDaysAgo, source: "manual", distanceMetres: 1, durationSeconds: 1, createdAt: 1, updatedAt: 1 });
    env.db.seed(logPath("ath", today, "l3"), { id: "l3", athleteId: "ath", date: today, source: "manual", distanceMetres: 1, durationSeconds: 1, createdAt: 1, updatedAt: 1 });
    env.db.seed(conversationMessagesPath("ath"), {
      m1: { id: "m1", senderId: "ath", text: "Hi", sentAt: NOW - 1000 },
      m2: { id: "m2", senderId: "coach", text: "Hello", sentAt: NOW - 500 },
      m3: { id: "m3", senderId: "ath", text: "Question", sentAt: NOW - 100 },
    });
    env.db.seed(logCommentPath("ath", "l2", "c1"), { id: "c1", authorId: "ath", authorDisplayName: "Alex", text: "Felt good", createdAt: NOW - DAY });

    expect(await refreshClientSummary(env.deps, "ath")).toBe("updated");

    expect(env.db.value(clientSummaryPath("coach", "ath"))).toEqual({
      athleteId: "ath",
      displayName: "Alex Chen",
      lastLogDate: today,
      missedRuns7d: 1,
      plannedRuns7d: 2,
      completedRuns7d: 1,
      unreadMessages: 1,
      unreadComments: 1,
      updatedAt: NOW,
    });
  });

  it("uses the coach passed in, without reading athleteCoach", async () => {
    const env = testEnv(NOW);
    env.db.seed(relationshipPath("coach", "ath"), { coachId: "coach", athleteId: "ath", athleteDisplayName: "Alex Chen", status: "active", startedAt: 1 });
    expect(await refreshClientSummary(env.deps, "ath", "coach")).toBe("updated");
    expect(env.db.value(clientSummaryPath("coach", "ath"))).toMatchObject({ displayName: "Alex Chen" });
  });

  it("recomputes from the database each time, so a later change shows", async () => {
    const env = testEnv(NOW);
    withRelationship(env);
    await refreshClientSummary(env.deps, "ath");
    expect(env.db.value(clientSummaryPath("coach", "ath")).unreadMessages).toBe(0);
    env.db.seed(conversationMessagesPath("ath"), { m1: { id: "m1", senderId: "ath", text: "Hi", sentAt: NOW } });
    await refreshClientSummary(env.deps, "ath");
    expect(env.db.value(clientSummaryPath("coach", "ath")).unreadMessages).toBe(1);
  });
});

describe("removeClientSummary", () => {
  it("removes the coach's row for the athlete", async () => {
    const env = testEnv(NOW);
    withRelationship(env);
    await refreshClientSummary(env.deps, "ath");
    await removeClientSummary(env.deps, "ath", "coach");
    expect(env.db.value(clientSummaryPath("coach", "ath"))).toBeNull();
  });
});

describe("refreshClientSummary and injuries", () => {
  const injury = (severity: string, status = "open") => ({ title: "Left calf", severity, status, startedOn: "2026-12-18", createdAt: 1, updatedAt: 1, ...(status === "healed" ? { healedAt: 2 } : {}) });

  it("writes the open injuries and the worst one on the coach's row", async () => {
    const env = testEnv(NOW);
    withRelationship(env);
    env.db.seed(injuryPath("ath", "i1"), injury("managing"));
    env.db.seed(injuryPath("ath", "i2"), injury("needs-attention"));
    env.db.seed(injuryPath("ath", "i3"), injury("needs-attention", "healed"));
    await refreshClientSummary(env.deps, "ath");
    expect(env.db.value(clientSummaryPath("coach", "ath"))).toMatchObject({ openInjuries: 2, worstInjury: "needs-attention" });
  });

  it("changes when an injury is updated, and drops the fields when the last one heals", async () => {
    const env = testEnv(NOW);
    withRelationship(env);
    env.db.seed(injuryPath("ath", "i1"), injury("needs-attention"));
    await refreshClientSummary(env.deps, "ath");
    env.db.seed(injuryPath("ath", "i1"), injury("managing"));
    await refreshClientSummary(env.deps, "ath");
    expect(env.db.value(clientSummaryPath("coach", "ath"))).toMatchObject({ worstInjury: "managing" });
    env.db.seed(injuryPath("ath", "i1"), injury("managing", "healed"));
    await refreshClientSummary(env.deps, "ath");
    expect(env.db.value(clientSummaryPath("coach", "ath"))).not.toHaveProperty("openInjuries");
  });

  it("ignores an injury record that is not valid", async () => {
    const env = testEnv(NOW);
    withRelationship(env);
    env.db.seed(injuryPath("ath", "i1"), { title: "x", severity: "dire", status: "open" });
    await refreshClientSummary(env.deps, "ath");
    expect(env.db.value(clientSummaryPath("coach", "ath"))).not.toHaveProperty("openInjuries");
  });
});


describe("refreshClientSummary and strength sessions (D-123)", () => {
  it("writes the strength count from the sessions in the window, and leaves the run counts as they were", async () => {
    const env = testEnv(NOW);
    withRelationship(env);
    const yesterday = utcDateKey(NOW - DAY);
    env.db.seed(`strengthSessions/ath/${yesterday}/s1`, { id: "s1", athleteId: "ath", date: yesterday, source: "manual", durationSeconds: 2700, createdAt: 1, updatedAt: 1 });
    env.db.seed(`strengthSessions/ath/2026-11-01/old`, { id: "old", athleteId: "ath", date: "2026-11-01", source: "manual", durationSeconds: 2700, createdAt: 1, updatedAt: 1 });

    await refreshClientSummary(env.deps, "ath");
    const row = env.db.value(clientSummaryPath("coach", "ath")) as Record<string, unknown>;
    expect(row).toMatchObject({ strengthSessions7d: 1, missedRuns7d: 0, completedRuns7d: 0, plannedRuns7d: 0 });
  });
});
