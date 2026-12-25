import { describe, expect, it } from "vitest";
import { logPath, planDraftPath, planPath, relationshipPath, workoutPath, workoutsPath } from "@milesstill/firebase/paths";
import { asUser, expectCode, seedAccount, testEnv, uuidFor, type TestEnv } from "../lib/testing";
import { assignPlan, deleteDraft, removePlan, savePlan } from "./training";

/** A coach with an active relationship with an athlete. */
function rosterEnv(): TestEnv {
  const env = testEnv();
  seedAccount(env, "coach1", { roles: ["coach"], status: "active" });
  seedAccount(env, "ath", { roles: ["athlete"], status: "active" });
  env.db.seed(relationshipPath("coach1", "ath"), { coachId: "coach1", athleteId: "ath", status: "active", startedAt: 1, athleteDisplayName: "A" });
  return env;
}

const workout = (overrides: Record<string, unknown> = {}) => ({
  date: "2027-02-01",
  title: "Easy 8 km",
  type: "easy",
  distanceMetres: 8000,
  durationSeconds: 2700,
  zone: 2,
  ...overrides,
});

const plan = (overrides: Record<string, unknown> = {}) => ({
  name: "Spring build",
  startDate: "2027-02-01",
  endDate: "2027-02-07",
  ...overrides,
});

describe("savePlan", () => {
  it("refuses an athlete, who cannot write plans", async () => {
    const env = rosterEnv();
    await expectCode(savePlan.handle(asUser("ath", { athleteId: "ath", plan: plan(), workouts: [] }), env.deps), "permission-denied");
  });

  it("refuses a coach with no relationship to the athlete", async () => {
    const env = rosterEnv();
    seedAccount(env, "coach2", { roles: ["coach"], status: "active" });
    await expectCode(savePlan.handle(asUser("coach2", { athleteId: "ath", plan: plan(), workouts: [] }), env.deps), "permission-denied");
  });

  it("refuses an athlete whose relationship has ended", async () => {
    const env = rosterEnv();
    env.db.seed(relationshipPath("coach1", "ath"), { coachId: "coach1", athleteId: "ath", status: "ended", startedAt: 1, endedAt: 2, athleteDisplayName: "A" });
    await expectCode(savePlan.handle(asUser("coach1", { athleteId: "ath", plan: plan(), workouts: [] }), env.deps), "permission-denied");
  });

  it("writes a draft with a new plan id, keyed workouts, and the coach as owner", async () => {
    const env = rosterEnv();
    const result = await savePlan.handle(
      asUser("coach1", { athleteId: "ath", plan: plan({ description: "Base" }), workouts: [workout(), workout({ date: "2027-02-03", title: "Tempo", type: "tempo", zone: 4 })] }),
      env.deps,
    );

    expect(result).toEqual({ planId: uuidFor(1), updatedAt: env.now(), workoutCount: 2 });
    const draft = env.db.value(planDraftPath("coach1", result.planId));
    expect(draft.plan).toMatchObject({ id: result.planId, athleteId: "ath", coachId: "coach1", name: "Spring build", description: "Base", startDate: "2027-02-01", endDate: "2027-02-07", createdAt: env.now() });
    expect(Object.keys(draft.workouts)).toEqual([uuidFor(2), uuidFor(3)]);
    expect(draft.workouts[uuidFor(2)]).toMatchObject({ planId: result.planId, athleteId: "ath", date: "2027-02-01", type: "easy" });
    // The draft is not visible to the athlete: it is not under their plans.
    expect(env.db.value(planPath("ath", result.planId))).toBeNull();
  });

  it("updates an existing draft and keeps when it was created", async () => {
    const env = rosterEnv();
    const first = await savePlan.handle(asUser("coach1", { athleteId: "ath", plan: plan(), workouts: [workout()] }), env.deps);
    const created = env.db.value(planDraftPath("coach1", first.planId)).plan.createdAt;
    env.advance(5000);
    const second = await savePlan.handle(
      asUser("coach1", { athleteId: "ath", planId: first.planId, plan: plan({ name: "Renamed" }), workouts: [] }),
      env.deps,
    );
    expect(second).toEqual({ planId: first.planId, updatedAt: env.now(), workoutCount: 0 });
    const draft = env.db.value(planDraftPath("coach1", first.planId));
    expect(draft.plan).toMatchObject({ name: "Renamed", createdAt: created, updatedAt: env.now() });
    expect(draft.workouts).toBeUndefined();
  });

  it("refuses a workout outside the plan's dates", async () => {
    const env = rosterEnv();
    await expectCode(
      savePlan.handle(asUser("coach1", { athleteId: "ath", plan: plan(), workouts: [workout({ date: "2027-03-01" })] }), env.deps),
      "invalid-argument",
    );
  });

  it("refuses two workouts with the same id", async () => {
    const env = rosterEnv();
    const id = "11111111-2222-4333-8444-555555555555";
    await expectCode(
      savePlan.handle(asUser("coach1", { athleteId: "ath", plan: plan(), workouts: [workout({ id }), workout({ id })] }), env.deps),
      "invalid-argument",
    );
  });

  it("refuses a plan that ends before it starts", async () => {
    const env = rosterEnv();
    await expectCode(
      savePlan.handle(asUser("coach1", { athleteId: "ath", plan: plan({ endDate: "2027-01-01" }), workouts: [] }), env.deps),
      "invalid-argument",
    );
  });

  it("refuses more than 500 workouts, and a distance above the limit", async () => {
    const env = rosterEnv();
    const many = Array.from({ length: 501 }, () => workout());
    await expectCode(savePlan.handle(asUser("coach1", { athleteId: "ath", plan: plan(), workouts: many }), env.deps), "invalid-argument");
    await expectCode(
      savePlan.handle(asUser("coach1", { athleteId: "ath", plan: plan(), workouts: [workout({ distanceMetres: 2_000_000 })] }), env.deps),
      "invalid-argument",
    );
  });
});

describe("assignPlan", () => {
  it("refuses an athlete", async () => {
    const env = rosterEnv();
    await expectCode(assignPlan.handle(asUser("ath", { planId: "p1", athleteId: "ath" }), env.deps), "permission-denied");
  });

  it("refuses an athlete who is not on the coach's roster", async () => {
    const env = rosterEnv();
    const saved = await savePlan.handle(asUser("coach1", { athleteId: "ath", plan: plan(), workouts: [] }), env.deps);
    seedAccount(env, "other", { roles: ["athlete"], status: "active" });
    await expectCode(assignPlan.handle(asUser("coach1", { planId: saved.planId, athleteId: "other" }), env.deps), "permission-denied");
  });

  it("returns not-found for a draft that does not exist", async () => {
    const env = rosterEnv();
    await expectCode(assignPlan.handle(asUser("coach1", { planId: "missing", athleteId: "ath" }), env.deps), "not-found");
  });

  it("copies the plan and each workout to the athlete, and keeps the draft", async () => {
    const env = rosterEnv();
    const saved = await savePlan.handle(
      asUser("coach1", { athleteId: "ath", plan: plan(), workouts: [workout(), workout({ date: "2027-02-04", title: "Long", type: "long" })] }),
      env.deps,
    );
    env.advance(1000);
    const result = await assignPlan.handle(asUser("coach1", { planId: saved.planId, athleteId: "ath" }), env.deps);

    expect(result).toEqual({ assignedAt: env.now(), workoutCount: 2 });
    expect(env.db.value(planPath("ath", saved.planId))).toMatchObject({ id: saved.planId, athleteId: "ath", coachId: "coach1", startDate: "2027-02-01", endDate: "2027-02-07" });
    expect(env.db.value(workoutPath("ath", "2027-02-01" as never, uuidFor(2)))).toMatchObject({ planId: saved.planId, athleteId: "ath", title: "Easy 8 km" });
    expect(env.db.value(workoutPath("ath", "2027-02-04" as never, uuidFor(3)))).toMatchObject({ type: "long" });
    expect(env.db.value(planDraftPath("coach1", saved.planId))).not.toBeNull();
  });

  it("notifies the athlete that the plan was assigned (kind plan)", async () => {
    const env = rosterEnv();
    const saved = await savePlan.handle(asUser("coach1", { athleteId: "ath", plan: plan(), workouts: [workout()] }), env.deps);
    await assignPlan.handle(asUser("coach1", { planId: saved.planId, athleteId: "ath" }), env.deps);
    const notes = Object.values((env.db.value("notifications/ath") ?? {}) as Record<string, { kind: string; link: string; title: string }>);
    expect(notes).toEqual([expect.objectContaining({ kind: "plan", link: "/app/", title: "coach1 assigned a plan" })]);
    expect(env.db.value("notifications/coach1")).toBeNull();
  });

  it("replaces the plan's workouts on a second assign, and leaves other plans' workouts alone", async () => {
    const env = rosterEnv();
    const kept = "aaaaaaaa-1111-4222-8333-444444444444";
    const dropped = "bbbbbbbb-1111-4222-8333-444444444444";
    const first = await savePlan.handle(
      asUser("coach1", {
        athleteId: "ath",
        plan: plan(),
        workouts: [workout({ id: kept }), workout({ id: dropped, date: "2027-02-02", title: "Gone soon" })],
      }),
      env.deps,
    );
    await assignPlan.handle(asUser("coach1", { planId: first.planId, athleteId: "ath" }), env.deps);
    // Another plan's workout on the same day as the first.
    env.db.seed(workoutPath("ath", "2027-02-01" as never, "other-plan-workout"), {
      id: "other-plan-workout",
      planId: "someone-else",
      athleteId: "ath",
      date: "2027-02-01",
      title: "Other",
      type: "rest",
    });

    // Re-save with one workout dropped and the other moved to a new day, then assign again.
    await savePlan.handle(
      asUser("coach1", { athleteId: "ath", planId: first.planId, plan: plan(), workouts: [workout({ id: kept, date: "2027-02-05", title: "Moved" })] }),
      env.deps,
    );
    const result = await assignPlan.handle(asUser("coach1", { planId: first.planId, athleteId: "ath" }), env.deps);

    expect(result.workoutCount).toBe(1);
    const days = env.db.value(workoutsPath("ath")) as Record<string, Record<string, { planId: string; title: string }>>;
    expect(days["2027-02-01"]).toEqual({ "other-plan-workout": expect.objectContaining({ planId: "someone-else" }) });
    expect(days["2027-02-02"]).toBeUndefined();
    expect(days["2027-02-05"]).toEqual({ [kept]: expect.objectContaining({ title: "Moved", planId: first.planId }) });
  });

  it("removes the workouts of a plan whose dates moved, from the old range", async () => {
    const env = rosterEnv();
    const id = "aaaaaaaa-1111-4222-8333-444444444444";
    const saved = await savePlan.handle(asUser("coach1", { athleteId: "ath", plan: plan(), workouts: [workout({ id })] }), env.deps);
    await assignPlan.handle(asUser("coach1", { planId: saved.planId, athleteId: "ath" }), env.deps);
    expect(env.db.value(workoutPath("ath", "2027-02-01" as never, id))).not.toBeNull();

    await savePlan.handle(
      asUser("coach1", {
        athleteId: "ath",
        planId: saved.planId,
        plan: plan({ startDate: "2027-03-01", endDate: "2027-03-07" }),
        workouts: [workout({ id, date: "2027-03-02" })],
      }),
      env.deps,
    );
    await assignPlan.handle(asUser("coach1", { planId: saved.planId, athleteId: "ath" }), env.deps);

    expect(env.db.value(workoutPath("ath", "2027-02-01" as never, id))).toBeNull();
    expect(env.db.value(workoutPath("ath", "2027-03-02" as never, id))).not.toBeNull();
    expect(env.db.value(planPath("ath", saved.planId))).toMatchObject({ startDate: "2027-03-01" });
  });
});

/** A plan saved and assigned to the athlete, with two workouts. */
async function assignedPlan(env: TestEnv) {
  const saved = await savePlan.handle(
    asUser("coach1", { athleteId: "ath", plan: plan(), workouts: [workout(), workout({ date: "2027-02-04", title: "Long", type: "long" })] }),
    env.deps,
  );
  await assignPlan.handle(asUser("coach1", { planId: saved.planId, athleteId: "ath" }), env.deps);
  return saved.planId;
}

describe("removePlan", () => {
  it("refuses an athlete, and a coach with no relationship to the athlete", async () => {
    const env = rosterEnv();
    await expectCode(removePlan.handle(asUser("ath", { planId: "p1", athleteId: "ath" }), env.deps), "permission-denied");
    seedAccount(env, "coach2", { roles: ["coach"], status: "active" });
    const planId = await assignedPlan(env);
    await expectCode(removePlan.handle(asUser("coach2", { planId, athleteId: "ath" }), env.deps), "permission-denied");
    expect(env.db.value(planPath("ath", planId))).not.toBeNull();
  });

  it("returns not-found for a plan the athlete does not have", async () => {
    const env = rosterEnv();
    await expectCode(removePlan.handle(asUser("coach1", { planId: "missing", athleteId: "ath" }), env.deps), "not-found");
  });

  it("removes the plan and every workout that carries its id, and leaves other plans alone", async () => {
    const env = rosterEnv();
    const planId = await assignedPlan(env);
    const other = await savePlan.handle(asUser("coach1", { athleteId: "ath", plan: plan({ name: "Other" }), workouts: [workout({ date: "2027-02-03", title: "Keep" })] }), env.deps);
    await assignPlan.handle(asUser("coach1", { planId: other.planId, athleteId: "ath" }), env.deps);
    const keptId = Object.keys((env.db.value(workoutsPath("ath") + "/2027-02-03") as Record<string, unknown>) ?? {})[0];

    const result = await removePlan.handle(asUser("coach1", { planId, athleteId: "ath" }), env.deps);

    expect(result).toEqual({ removedAt: env.now(), workoutCount: 2, clearedRunCount: 0 });
    expect(env.db.value(planPath("ath", planId))).toBeNull();
    expect(env.db.value(workoutPath("ath", "2027-02-01" as never, uuidFor(2)))).toBeNull();
    expect(env.db.value(workoutPath("ath", "2027-02-04" as never, uuidFor(3)))).toBeNull();
    expect(env.db.value(workoutPath("ath", "2027-02-03" as never, keptId))).toMatchObject({ title: "Keep", planId: other.planId });
    expect(env.db.value(planPath("ath", other.planId))).toMatchObject({ name: "Other" });
  });

  it("keeps the run, and clears its match, when the run was matched to a removed workout", async () => {
    const env = rosterEnv();
    const planId = await assignedPlan(env);
    env.db.seed(logPath("ath", "2027-02-01" as never, "run-1"), { id: "run-1", athleteId: "ath", date: "2027-02-01", source: "manual", distanceMetres: 8100, durationSeconds: 2750, plannedWorkoutId: uuidFor(2), matchedBy: "athlete", createdAt: 1, updatedAt: 1 });
    env.db.seed(logPath("ath", "2027-02-05" as never, "run-2"), { id: "run-2", athleteId: "ath", date: "2027-02-05", source: "manual", distanceMetres: 5000, durationSeconds: 1500, createdAt: 1, updatedAt: 1 });

    const result = await removePlan.handle(asUser("coach1", { planId, athleteId: "ath" }), env.deps);

    expect(result.clearedRunCount).toBe(1);
    expect(env.db.value(logPath("ath", "2027-02-01" as never, "run-1"))).toMatchObject({ distanceMetres: 8100, durationSeconds: 2750 });
    expect(env.db.value(logPath("ath", "2027-02-01" as never, "run-1"))).not.toHaveProperty("plannedWorkoutId");
    expect(env.db.value(logPath("ath", "2027-02-01" as never, "run-1"))).not.toHaveProperty("matchedBy");
    expect(env.db.value(logPath("ath", "2027-02-05" as never, "run-2"))).toMatchObject({ distanceMetres: 5000 });
  });

  it("leaves a run matched to a workout of another plan as it is", async () => {
    const env = rosterEnv();
    const planId = await assignedPlan(env);
    const other = await savePlan.handle(asUser("coach1", { athleteId: "ath", plan: plan({ name: "Other" }), workouts: [workout({ date: "2027-02-03", title: "Keep" })] }), env.deps);
    await assignPlan.handle(asUser("coach1", { planId: other.planId, athleteId: "ath" }), env.deps);
    env.db.seed(logPath("ath", "2027-02-03" as never, "run-3"), { id: "run-3", athleteId: "ath", date: "2027-02-03", source: "manual", distanceMetres: 8000, durationSeconds: 2700, plannedWorkoutId: uuidFor(4), matchedBy: "auto", createdAt: 1, updatedAt: 1 });

    await removePlan.handle(asUser("coach1", { planId, athleteId: "ath" }), env.deps);

    expect(env.db.value(logPath("ath", "2027-02-03" as never, "run-3"))).toMatchObject({ plannedWorkoutId: uuidFor(4), matchedBy: "auto" });
  });
});

describe("deleteDraft", () => {
  it("refuses an athlete", async () => {
    const env = rosterEnv();
    await expectCode(deleteDraft.handle(asUser("ath", { planId: "p1" }), env.deps), "permission-denied");
  });

  it("returns not-found for a draft the coach does not have, and does not reveal another coach's", async () => {
    const env = rosterEnv();
    seedAccount(env, "coach2", { roles: ["coach"], status: "active" });
    env.db.seed(planDraftPath("coach2", "p-other"), { plan: { id: "p-other", coachId: "coach2", athleteId: "ath", name: "Theirs", startDate: "2027-02-01", endDate: "2027-02-07", createdAt: 1, updatedAt: 1 }, workouts: {} });
    await expectCode(deleteDraft.handle(asUser("coach1", { planId: "p-other" }), env.deps), "not-found");
    expect(env.db.value(planDraftPath("coach2", "p-other"))).not.toBeNull();
  });

  it("deletes the coach's draft and does not touch an assigned copy of it", async () => {
    const env = rosterEnv();
    const planId = await assignedPlan(env);
    const result = await deleteDraft.handle(asUser("coach1", { planId }), env.deps);
    expect(result).toEqual({ deletedAt: env.now() });
    expect(env.db.value(planDraftPath("coach1", planId))).toBeNull();
    expect(env.db.value(planPath("ath", planId))).not.toBeNull();
  });
});
