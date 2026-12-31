import { describe, expect, it } from "vitest";
import { logPath, planPath, racePath, workoutPath, workoutsPath } from "@milesstill/firebase/paths";
import { asUser, asVisitor, expectCode, seedAccount, testEnv, uuidFor, type TestEnv } from "../lib/testing";
import { savePlan } from "./training";

/** The owner's account, with no plan yet. */
function ownerEnv(): TestEnv {
  const env = testEnv();
  seedAccount(env, "ath", { owner: true });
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
  startDate: "2027-02-01",
  endDate: "2027-02-07",
  ...overrides,
});

describe("savePlan", () => {
  it("ends the plan on race day when there is a race, whatever end the request sends", async () => {
    const env = ownerEnv();
    env.db.seed(racePath("ath"), { name: "Harbor Marathon", date: "2027-02-14" });
    await savePlan.handle(asUser("ath", plan({ endDate: "2027-03-01", workouts: [] })), env.deps);
    expect(env.db.value(planPath("ath")).endDate).toBe("2027-02-14");
  });

  it("refuses a plan whose race is dated before the plan starts", async () => {
    const env = ownerEnv();
    env.db.seed(racePath("ath"), { name: "Harbor Marathon", date: "2027-01-10" });
    await expectCode(savePlan.handle(asUser("ath", plan({ workouts: [] })), env.deps), "invalid-argument");
  });
  it("refuses a signed-in account that is not the owner, and a signed-out request", async () => {
    const env = ownerEnv();
    await expectCode(savePlan.handle(asVisitor("ath", plan({ workouts: [] })), env.deps), "permission-denied");
    await expectCode(savePlan.handle(asUser(null, plan({ workouts: [] })), env.deps), "unauthenticated");
    expect(env.db.value(planPath("ath"))).toBeNull();
  });

  it("writes the plan at the owner's path, with its workouts keyed by id and no plan id", async () => {
    const env = ownerEnv();
    const result = await savePlan.handle(
      asUser("ath", plan({ description: "  Base  ", workouts: [workout(), workout({ date: "2027-02-03", title: "Tempo", type: "tempo", zone: 4 })] })),
      env.deps,
    );

    expect(result).toEqual({ savedAt: env.now(), workoutCount: 2, clearedRunCount: 0 });
    expect(env.db.value(planPath("ath"))).toEqual({ startDate: "2027-02-01", endDate: "2027-02-07", description: "Base", createdAt: env.now(), updatedAt: env.now() });
    expect(env.db.value(workoutPath("ath", "2027-02-01" as never, uuidFor(1)))).toEqual({
      id: uuidFor(1),
      athleteId: "ath",
      date: "2027-02-01",
      title: "Easy 8 km",
      type: "easy",
      distanceMetres: 8000,
      durationSeconds: 2700,
      zone: 2,
    });
    expect(env.db.value(workoutPath("ath", "2027-02-03" as never, uuidFor(2)))).toMatchObject({ title: "Tempo", type: "tempo" });
  });

  it("keeps when the plan was first saved, and moves its updated time on each save", async () => {
    const env = ownerEnv();
    await savePlan.handle(asUser("ath", plan({ description: "Base", workouts: [] })), env.deps);
    const created = env.now();
    env.advance(5000);
    await savePlan.handle(asUser("ath", plan({ endDate: "2027-02-14", workouts: [] })), env.deps);
    const stored = env.db.value(planPath("ath"));
    expect(stored).toMatchObject({ endDate: "2027-02-14", createdAt: created, updatedAt: env.now() });
    expect(stored).not.toHaveProperty("description");
  });

  it("makes the owner's workouts the ones saved: a workout left out is removed, and a moved one leaves its old day", async () => {
    const env = ownerEnv();
    const kept = "aaaaaaaa-1111-4222-8333-444444444444";
    const dropped = "bbbbbbbb-1111-4222-8333-444444444444";
    await savePlan.handle(asUser("ath", plan({ workouts: [workout({ id: kept }), workout({ id: dropped, date: "2027-02-02", title: "Gone soon" })] })), env.deps);
    // Another owner's workout is not the owner's to change.
    env.db.seed(workoutPath("other", "2027-02-01" as never, "theirs"), { id: "theirs", athleteId: "other", date: "2027-02-01", title: "Other", type: "rest" });

    const result = await savePlan.handle(asUser("ath", plan({ workouts: [workout({ id: kept, date: "2027-02-05", title: "Moved" })] })), env.deps);

    expect(result.workoutCount).toBe(1);
    const days = env.db.value(workoutsPath("ath")) as Record<string, Record<string, { title: string }>>;
    expect(Object.keys(days)).toEqual(["2027-02-05"]);
    expect(days["2027-02-05"]).toEqual({ [kept]: expect.objectContaining({ title: "Moved" }) });
    expect(env.db.value(workoutPath("other", "2027-02-01" as never, "theirs"))).not.toBeNull();
  });

  it("clears the match of a run whose planned workout is removed, and keeps the run", async () => {
    const env = ownerEnv();
    const kept = "aaaaaaaa-1111-4222-8333-444444444444";
    const removed = "cccccccc-1111-4222-8333-444444444444";
    await savePlan.handle(asUser("ath", plan({ workouts: [workout({ id: kept }), workout({ id: removed, date: "2027-02-04", title: "Long", type: "long" })] })), env.deps);
    env.db.seed(logPath("ath", "2027-02-04" as never, "run-1"), {
      id: "run-1",
      athleteId: "ath",
      date: "2027-02-04",
      source: "manual",
      distanceMetres: 16100,
      durationSeconds: 5200,
      plannedWorkoutId: removed,
      matchedBy: "athlete",
      createdAt: 1,
      updatedAt: 1,
    });
    env.db.seed(logPath("ath", "2027-02-01" as never, "run-2"), { id: "run-2", athleteId: "ath", date: "2027-02-01", source: "manual", distanceMetres: 8000, durationSeconds: 2700, plannedWorkoutId: kept, matchedBy: "auto", createdAt: 1, updatedAt: 1 });

    const result = await savePlan.handle(asUser("ath", plan({ workouts: [workout({ id: kept })] })), env.deps);

    expect(result.clearedRunCount).toBe(1);
    expect(env.db.value(logPath("ath", "2027-02-04" as never, "run-1"))).toMatchObject({ distanceMetres: 16100, durationSeconds: 5200 });
    expect(env.db.value(logPath("ath", "2027-02-04" as never, "run-1"))).not.toHaveProperty("plannedWorkoutId");
    expect(env.db.value(logPath("ath", "2027-02-04" as never, "run-1"))).not.toHaveProperty("matchedBy");
    expect(env.db.value(logPath("ath", "2027-02-01" as never, "run-2"))).toMatchObject({ plannedWorkoutId: kept, matchedBy: "auto" });
  });

  it("refuses a workout outside the plan's dates, two workouts with one id, a plan that ends before it starts, and too many or too long workouts", async () => {
    const env = ownerEnv();
    await expectCode(savePlan.handle(asUser("ath", plan({ workouts: [workout({ date: "2027-03-01" })] })), env.deps), "invalid-argument");
    const id = "11111111-2222-4333-8444-555555555555";
    await expectCode(savePlan.handle(asUser("ath", plan({ workouts: [workout({ id }), workout({ id })] })), env.deps), "invalid-argument");
    await expectCode(savePlan.handle(asUser("ath", plan({ endDate: "2027-01-01", workouts: [] })), env.deps), "invalid-argument");
    const many = Array.from({ length: 501 }, () => workout());
    await expectCode(savePlan.handle(asUser("ath", plan({ workouts: many })), env.deps), "invalid-argument");
    await expectCode(savePlan.handle(asUser("ath", plan({ workouts: [workout({ distanceMetres: 2_000_000 })] })), env.deps), "invalid-argument");
    expect(env.db.value(planPath("ath"))).toBeNull();
  });
});
