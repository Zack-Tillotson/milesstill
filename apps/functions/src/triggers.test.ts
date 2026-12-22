import { describe, expect, it } from "vitest";
import { clientSummaryPath, relationshipPath } from "@milesstill/firebase/paths";
import { testEnv } from "./lib/testing";
import { handleRelationshipWritten } from "./triggers";

const NOW = Date.UTC(2026, 11, 20, 12);

describe("handleRelationshipWritten", () => {
  it("creates the summary row when the relationship becomes active", async () => {
    const env = testEnv(NOW);
    env.db.seed(relationshipPath("coach", "ath"), { coachId: "coach", athleteId: "ath", athleteDisplayName: "Alex Chen", status: "active", startedAt: 1 });
    await handleRelationshipWritten({ coachId: "coach", athleteId: "ath" }, { coachId: "coach", athleteId: "ath", athleteDisplayName: "Alex Chen", status: "active", startedAt: 1 }, env.deps);
    expect(env.db.value(clientSummaryPath("coach", "ath"))).toMatchObject({ displayName: "Alex Chen", missedRuns7d: 0 });
  });

  it("deletes the summary row when the relationship ends", async () => {
    const env = testEnv(NOW);
    env.db.seed(clientSummaryPath("coach", "ath"), { athleteId: "ath", displayName: "Alex Chen", missedRuns7d: 0, plannedRuns7d: 0, completedRuns7d: 0, unreadMessages: 0, unreadComments: 0, updatedAt: 1 });
    await handleRelationshipWritten({ coachId: "coach", athleteId: "ath" }, { coachId: "coach", athleteId: "ath", athleteDisplayName: "Alex Chen", status: "ended", startedAt: 1, endedAt: NOW }, env.deps);
    expect(env.db.value(clientSummaryPath("coach", "ath"))).toBeNull();
  });

  it("deletes the summary row when the relationship is removed", async () => {
    const env = testEnv(NOW);
    env.db.seed(clientSummaryPath("coach", "ath"), { athleteId: "ath", displayName: "Alex Chen", missedRuns7d: 0, plannedRuns7d: 0, completedRuns7d: 0, unreadMessages: 0, unreadComments: 0, updatedAt: 1 });
    await handleRelationshipWritten({ coachId: "coach", athleteId: "ath" }, null, env.deps);
    expect(env.db.value(clientSummaryPath("coach", "ath"))).toBeNull();
  });
});
