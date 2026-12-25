import { describe, expect, it, vi } from "vitest";
import type { PlannedWorkout, RunLog } from "@milesstill/training";
import { resetPatch, editRunLog } from "@milesstill/training";
import { buildTrainingPorts } from "./adapter";
import { createFakeTrainingStore, type FakeTrainingStore } from "./fakeDatabase";
import { toLogs, toStrengthSessions, toWorkouts } from "./mapping";

const today = "2026-12-20";
const athlete = "athlete-alex";

const workout = (title: string, extra: Record<string, unknown> = {}) => ({ planId: "plan-1", title, ...extra });

function setup(tree: Record<string, unknown> = {}) {
  const store = createFakeTrainingStore(tree);
  const savePlan = vi.fn(async (input: { workouts: unknown[] }) => ({ planId: "plan-new", updatedAt: 5, workoutCount: input.workouts.length }));
  const assignPlan = vi.fn(async () => ({ assignedAt: 6, workoutCount: 2 }));
  const removePlan = vi.fn(async () => ({ removedAt: 7, workoutCount: 2, clearedRunCount: 1 }));
  const deleteDraft = vi.fn(async () => ({ deletedAt: 8 }));
  const ports = buildTrainingPorts({ store, savePlan, assignPlan, removePlan, deleteDraft, today: () => today, now: () => 1000 });
  return { store, ports, savePlan, assignPlan, removePlan, deleteDraft };
}

/** The first value a live subscription sends. */
function firstValue<T>(subscribe: (onData: (value: T) => void) => () => void): Promise<T> {
  return new Promise((resolve) => {
    const stop = subscribe((value) => {
      stop();
      resolve(value);
    });
  });
}

/** Every value a live subscription sends, after one tick for the first. */
async function settle() {
  await new Promise((resolve) => setTimeout(resolve, 0));
}

describe("mapping", () => {
  it("reads a day of workouts, takes the date from the key, and leaves out a record it cannot read", () => {
    const workouts = toWorkouts(
      {
        "2026-12-19": {
          w1: workout("Easy", { type: "easy", distanceMetres: 8000, zone: 2 }),
          bad: { type: "swim", title: "Swim" },
          noTitle: { type: "easy" },
        },
        "not-a-date": { w2: workout("Long", { type: "long" }) },
      },
      athlete,
    );
    expect(workouts).toEqual([
      { id: "w1", planId: "plan-1", athleteId: athlete, date: "2026-12-19", title: "Easy", type: "easy", distanceMetres: 8000, zone: 2 },
    ]);
  });

  it("drops a zone or feeling that is out of range, and keeps the rest of the log", () => {
    const logs = toLogs(
      {
        "2026-12-19": {
          L1: { source: "garmin", distanceMetres: 10000, durationSeconds: 3000, zone: 9, feeling: 11, original: { distanceMetres: 10400, durationSeconds: 3000, zone: 2 } },
          L2: { source: "strava", distanceMetres: 1, durationSeconds: 1 },
          L3: { source: "manual", distanceMetres: "far", durationSeconds: 1 },
        },
      },
      athlete,
    );
    expect(logs).toHaveLength(1);
    expect(logs[0]).toMatchObject({ id: "L1", date: "2026-12-19", source: "garmin", distanceMetres: 10000, original: { distanceMetres: 10400, durationSeconds: 3000, zone: 2 } });
    expect(logs[0]).not.toHaveProperty("zone");
    expect(logs[0]).not.toHaveProperty("feeling");
  });
});

describe("plans and workouts", () => {
  const tree = {
    workouts: {
      [athlete]: {
        "2026-12-18": { w1: workout("Tempo", { type: "tempo", distanceMetres: 12000 }) },
        "2026-12-19": { w2: workout("Long", { type: "long", distanceMetres: 18000 }) },
        "2026-12-25": { w3: workout("Later", { type: "easy" }) },
      },
    },
  };

  it("sends the workouts of a range, in date order, and only those in the range", async () => {
    const { ports } = setup(tree);
    const week = await firstValue<PlannedWorkout[]>((onData) => ports.plans.subscribeWorkouts(athlete, "2026-12-14", "2026-12-20", onData));
    expect(week.map((w) => w.id)).toEqual(["w1", "w2"]);
    const first = await firstValue<PlannedWorkout[]>((onData) => ports.plans.subscribeWorkouts(athlete, "2026-12-18", "2026-12-18", onData));
    expect(first.map((w) => w.id)).toEqual(["w1"]);
    const later = await firstValue<PlannedWorkout[]>((onData) => ports.plans.subscribeWorkouts(athlete, "2026-12-19", "2026-12-25", onData));
    expect(later.map((w) => w.id)).toEqual(["w2", "w3"]);
  });

  it("sends a live update when a workout in the range changes", async () => {
    const { ports, store } = setup(tree);
    const seen: string[][] = [];
    const stop = ports.plans.subscribeWorkouts(athlete, "2026-12-18", "2026-12-19", (workouts) => seen.push(workouts.map((w) => w.title)));
    await settle();
    await store.write(`workouts/${athlete}/2026-12-19/w2`, { ...workout("Long run, moved", { type: "long" }) });
    await settle();
    stop();
    expect(seen.at(-1)).toEqual(["Tempo", "Long run, moved"]);
  });

  it("finds a workout by id on any date, and returns null for an unknown id", async () => {
    const { ports } = setup(tree);
    expect((await ports.plans.getWorkout(athlete, "w3"))?.date).toBe("2026-12-25");
    expect(await ports.plans.getWorkout(athlete, "nope")).toBeNull();
  });

  it("gives the active plan that covers today, and lists plans newest first", async () => {
    const { ports } = setup({
      plans: {
        [athlete]: {
          old: { name: "Old", startDate: "2026-01-05", endDate: "2026-03-01", coachId: "coach", createdAt: 1, updatedAt: 1 },
          current: { name: "Marathon", startDate: "2026-12-07", endDate: "2027-02-28", coachId: "coach", createdAt: 2, updatedAt: 9 },
        },
      },
    });
    expect((await ports.plans.getActivePlan(athlete))?.id).toBe("current");
    expect((await ports.plans.listPlans(athlete)).map((p) => p.id)).toEqual(["current", "old"]);
    expect(await ports.plans.getActivePlan("nobody")).toBeNull();
  });
});

describe("logs", () => {
  it("creates a manual log with a key from the database, stores a record with no undefined values, and returns it", async () => {
    const { ports, store } = setup();
    const log = await ports.logs.createLog({ athleteId: athlete, date: today, distanceMetres: 8000, durationSeconds: 2640 });
    expect(log).toEqual({
      id: "key-1",
      athleteId: athlete,
      date: today,
      source: "manual",
      distanceMetres: 8000,
      durationSeconds: 2640,
      createdAt: 1000,
      updatedAt: 1000,
    });
    expect(store.get(`logs/${athlete}/${today}/key-1`)).toEqual(log);
    expect(store.writes).toEqual([`logs/${athlete}/${today}/key-1`]);
  });

  it("keeps the plan link and matching on a log created for a planned run", async () => {
    const { ports, store } = setup();
    await ports.logs.createLog({ athleteId: athlete, date: today, plannedWorkoutId: "w9", matchedBy: "athlete", distanceMetres: 8000, durationSeconds: 2640, zone: 2 });
    expect(store.get(`logs/${athlete}/${today}/key-1`)).toMatchObject({ plannedWorkoutId: "w9", matchedBy: "athlete", zone: 2 });
  });

  it("keeps the original of an import on an edit, and puts it back on a reset", async () => {
    const imported: RunLog = {
      id: "g1",
      athleteId: athlete,
      date: "2026-12-19",
      source: "garmin",
      distanceMetres: 10000,
      durationSeconds: 3120,
      zone: 2,
      externalId: "ext-1",
      original: { distanceMetres: 10420, durationSeconds: 3150, zone: 2 },
      matchedBy: "auto",
      createdAt: 1,
      updatedAt: 1,
    };
    const { ports, store } = setup({ logs: { [athlete]: { "2026-12-19": { g1: imported } } } });

    const edited = await ports.logs.updateLog(athlete, "2026-12-19", "g1", { distanceMetres: 9800, comment: "Short." });
    expect(store.get(`logs/${athlete}/2026-12-19/g1`)).toEqual(edited);
    expect(edited.original).toEqual(imported.original);
    expect(edited.updatedAt).toBe(1000);

    const reset = resetPatch(edited);
    const restored = await ports.logs.updateLog(athlete, "2026-12-19", "g1", reset ?? {});
    expect(restored.distanceMetres).toBe(10420);
    expect(restored.original).toEqual(imported.original);
    expect(editRunLog(restored, {}, 0).original).toEqual(imported.original);
  });

  it("refuses to update a run that is not there", async () => {
    const { ports, store } = setup();
    await expect(ports.logs.updateLog(athlete, today, "missing", { distanceMetres: 1 })).rejects.toThrow("not found");
    expect(store.writes).toEqual([]);
  });

  it("reads one log, returns null for a missing one, and deletes a log", async () => {
    const { ports, store } = setup({ logs: { [athlete]: { [today]: { L1: { source: "manual", distanceMetres: 5000, durationSeconds: 1500 } } } } });
    expect((await ports.logs.getLog(athlete, today, "L1"))?.distanceMetres).toBe(5000);
    expect(await ports.logs.getLog(athlete, today, "L2")).toBeNull();
    await ports.logs.deleteLog(athlete, today, "L1");
    expect(store.get(`logs/${athlete}/${today}/L1`)).toBeNull();
    expect(await ports.logs.getLog(athlete, today, "L1")).toBeNull();
  });

  it("sends the logs of a range, and a new log reaches a live subscription", async () => {
    const { ports } = setup({ logs: { [athlete]: { "2026-12-01": { old: { source: "manual", distanceMetres: 1000, durationSeconds: 300 } } } } });
    const seen: RunLog[][] = [];
    const stop = ports.logs.subscribeLogs(athlete, "2026-12-14", "2026-12-20", (logs) => seen.push(logs));
    await settle();
    await ports.logs.createLog({ athleteId: athlete, date: today, distanceMetres: 8000, durationSeconds: 2640 });
    await settle();
    stop();
    expect(seen[0]).toEqual([]);
    expect(seen.at(-1)?.map((l) => l.id)).toEqual(["key-1"]);
  });
});

describe("authoring", () => {
  const coachTree = {
    planDrafts: {
      "coach-sam": {
        "draft-1": {
          plan: { name: "Autumn 10 K", startDate: "2027-01-04", endDate: "2027-02-14", coachId: "coach-sam", athleteId: "athlete-jo", createdAt: 1, updatedAt: 2 },
          workouts: { "wk-1": { date: "2027-01-05", title: "Easy", type: "easy", planId: "draft-1", athleteId: "athlete-jo", distanceMetres: 5000 } },
        },
      },
      "coach-other": {
        "draft-9": { plan: { name: "Not yours", startDate: "2027-01-04", endDate: "2027-02-14", coachId: "coach-other", athleteId: "x" }, workouts: {} },
      },
    },
  };

  it("lists only the coach's own drafts, with their workouts keyed by id", async () => {
    const { ports } = setup(coachTree);
    const drafts = await ports.authoring.listDrafts("coach-sam");
    expect(drafts.map((d) => d.plan.id)).toEqual(["draft-1"]);
    expect(Object.keys(drafts[0].workouts)).toEqual(["wk-1"]);
    expect(drafts[0].workouts["wk-1"]).toMatchObject({ date: "2027-01-05", athleteId: "athlete-jo" });
  });

  it("gets one draft, or null when there is none", async () => {
    const { ports } = setup(coachTree);
    expect((await ports.authoring.getDraft("coach-sam", "draft-1"))?.plan.name).toBe("Autumn 10 K");
    expect(await ports.authoring.getDraft("coach-sam", "missing")).toBeNull();
  });

  it("saves a draft through the savePlan callable and assigns through assignPlan", async () => {
    const { ports, savePlan, assignPlan } = setup(coachTree);
    const input = {
      athleteId: "athlete-jo",
      plan: { name: "Spring", startDate: "2027-03-01", endDate: "2027-03-07" },
      workouts: [{ date: "2027-03-02", title: "Easy", type: "easy" as const }],
    };
    expect(await ports.authoring.saveDraft(input)).toEqual({ planId: "plan-new", updatedAt: 5, workoutCount: 1 });
    expect(savePlan).toHaveBeenCalledWith(input);

    expect(await ports.authoring.assign("draft-1", "athlete-jo")).toEqual({ assignedAt: 6, workoutCount: 2 });
    expect(assignPlan).toHaveBeenCalledWith({ planId: "draft-1", athleteId: "athlete-jo" });
  });

  it("lists the plans assigned to an athlete", async () => {
    const { ports } = setup({ plans: { "athlete-jo": { "draft-1": { name: "Autumn", startDate: "2027-01-04", endDate: "2027-02-14", coachId: "coach-sam", createdAt: 1, updatedAt: 2 } } } });
    expect((await ports.authoring.listAssigned("athlete-jo")).map((p) => p.id)).toEqual(["draft-1"]);
  });
});

describe("the fake database", () => {
  it("refuses an undefined value, as the real database does", async () => {
    const store: FakeTrainingStore = createFakeTrainingStore();
    await expect(store.write("logs/a/2026-12-20/x", { distanceMetres: undefined })).rejects.toThrow("undefined");
  });

  it("removes a parent left empty", async () => {
    const store = createFakeTrainingStore({ logs: { a: { "2026-12-20": { x: { distanceMetres: 1 } } } } });
    await store.write("logs/a/2026-12-20/x", null);
    expect(store.get("logs")).toBeNull();
  });
});

describe("strength sessions (D-123)", () => {
  const raw = (over: Record<string, unknown> = {}) => ({ source: "manual", durationSeconds: 2700, createdAt: 1, updatedAt: 1, ...over });

  it("reads a session from its path, keeps only the fields it knows, and needs no distance", () => {
    const sessions = toStrengthSessions(
      { "2026-12-19": { s1: raw({ name: "Legs", zone: 2, totalSets: 20, totalReps: 180, averageHeartRate: 118, calories: 300, isImported: true }) } },
      athlete,
    );
    expect(sessions).toEqual([
      { id: "s1", athleteId: athlete, date: "2026-12-19", source: "manual", durationSeconds: 2700, name: "Legs", zone: 2, averageHeartRate: 118, calories: 300, totalSets: 20, totalReps: 180, createdAt: 1, updatedAt: 1 },
    ]);
  });

  it("leaves out a record with no source, no time, or a time of zero, and a day that is not a date", () => {
    const sessions = toStrengthSessions(
      { "2026-12-19": { a: raw({ source: "other" }), b: raw({ durationSeconds: undefined }), c: raw({ durationSeconds: 0 }), d: raw() }, notaday: { e: raw() } },
      athlete,
    );
    expect(sessions.map((s) => s.id)).toEqual(["d"]);
  });

  it("keeps the Garmin id and the type key a Garmin session came from", () => {
    const [session] = toStrengthSessions({ "2026-12-19": { g: raw({ source: "garmin", externalId: "99", activityTypeKey: "strength_training" }) } }, athlete);
    expect(session).toMatchObject({ source: "garmin", externalId: "99", activityTypeKey: "strength_training" });
  });

  it("creates a manual session under its day, lists it in range, edits it, moves it to another day, and deletes it", async () => {
    const { store, ports } = setup();
    const created = await ports.strength.create({ athleteId: athlete, date: "2026-12-19", durationSeconds: 2700, name: "Legs" });
    expect(created).toMatchObject({ source: "manual", name: "Legs", createdAt: 1000 });
    expect(store.get(`strengthSessions/${athlete}/2026-12-19/${created.id}`)).toMatchObject({ durationSeconds: 2700 });
    // Never in the runs: the only write is to the strength path.
    expect(store.writes).toEqual([`strengthSessions/${athlete}/2026-12-19/${created.id}`]);

    const listed = await firstValue<import("@milesstill/training").StrengthSession[]>((onData) => ports.strength.subscribe(athlete, "2026-12-14", "2026-12-20", onData));
    expect(listed.map((s) => s.id)).toEqual([created.id]);

    const edited = await ports.strength.update(athlete, "2026-12-19", created.id, { durationSeconds: 3000, name: null });
    expect(edited.durationSeconds).toBe(3000);
    expect(edited).not.toHaveProperty("name");

    const moved = await ports.strength.update(athlete, "2026-12-19", created.id, { date: "2026-12-18" });
    expect(moved.date).toBe("2026-12-18");
    expect(store.get(`strengthSessions/${athlete}/2026-12-18/${created.id}`)).toBeTruthy();
    expect(store.get(`strengthSessions/${athlete}/2026-12-19/${created.id}`)).toBeFalsy();

    await ports.strength.delete(athlete, "2026-12-18", created.id);
    expect(store.get(`strengthSessions/${athlete}/2026-12-18/${created.id}`)).toBeFalsy();
  });

  it("refuses to edit a session that is not there, or one that came from Garmin", async () => {
    const { ports } = setup({ strengthSessions: { [athlete]: { "2026-12-19": { g1: raw({ source: "garmin", externalId: "9", activityTypeKey: "strength_training" }) } } } });
    await expect(ports.strength.update(athlete, "2026-12-19", "missing", { durationSeconds: 5 })).rejects.toThrow(/not found/);
    await expect(ports.strength.update(athlete, "2026-12-19", "g1", { durationSeconds: 5 })).rejects.toThrow(/Garmin/);
  });

  it("removes an assigned plan through the removePlan callable, and deletes a draft through deleteDraft", async () => {
    const { ports, removePlan, deleteDraft } = setup();
    await expect(ports.authoring.removeAssigned("ath", "plan-1")).resolves.toEqual({ removedAt: 7, workoutCount: 2, clearedRunCount: 1 });
    expect(removePlan).toHaveBeenCalledWith({ planId: "plan-1", athleteId: "ath" });
    await expect(ports.authoring.deleteDraft("draft-1")).resolves.toEqual({ deletedAt: 8 });
    expect(deleteDraft).toHaveBeenCalledWith({ planId: "draft-1" });
  });
});
