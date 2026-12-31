import { describe, expect, it } from "vitest";
import { createMemoryTrainingPorts } from "./memoryTraining";
import { demoIds, demoTrainingSeed } from "./demo";
import { isEdited } from "../model/runLog";
import { weekRange, weekStartOf } from "../model/week";
import type { PlannedWorkout, RunLog, StrengthSession } from "../model/records";

const today = "2026-12-20";

function next<T>(subscribe: (onData: (value: T) => void) => () => void): Promise<T> {
  return new Promise((resolve) => {
    const stop = subscribe((value) => {
      stop();
      resolve(value);
    });
  });
}

describe("demo data", () => {
  const seed = demoTrainingSeed(today, 0);

  it("gives the owner one 12-week plan that covers today", () => {
    const plan = seed.plan!;
    expect(seed.owner).toBe(demoIds.athlete);
    expect(plan.startDate <= today && today <= plan.endDate).toBe(true);
    const weeks = (Date.parse(`${plan.endDate}T00:00:00Z`) - Date.parse(`${plan.startDate}T00:00:00Z`) + 86_400_000) / (7 * 86_400_000);
    expect(weeks).toBe(12);
  });

  it("has workouts in the week of today, including rest days, and every workout is inside the plan", () => {
    const plan = seed.plan!;
    const thisWeek = seed.workouts.filter((w) => w.date >= weekStartOf(today) && w.date <= weekRange(weekStartOf(today)).to);
    expect(thisWeek.map((w) => w.type)).toContain("rest");
    expect(thisWeek.length).toBeGreaterThanOrEqual(6);
    for (const workout of seed.workouts) {
      expect(workout.date >= plan.startDate && workout.date <= plan.endDate).toBe(true);
    }
  });

  it("has one imported Garmin log with its original values, and it has been edited", () => {
    const imports = seed.logs.filter((log) => log.source === "garmin");
    expect(imports).toHaveLength(1);
    const [imported] = imports;
    expect(imported.original).toBeDefined();
    expect(isEdited(imported)).toBe(true);
    expect(imported.date < today).toBe(true);
  });

  it("has a missed run, so one planned run before today has no log", () => {
    const missed = seed.workouts.filter((w) => w.type !== "rest" && w.date < today && !seed.logs.some((l) => l.date === w.date));
    expect(missed.length).toBeGreaterThanOrEqual(1);
  });
});

describe("createMemoryTrainingPorts", () => {
  it("sends the current workouts for a range, in date order", async () => {
    const ports = createMemoryTrainingPorts(demoTrainingSeed(today, 0));
    const week = weekRange(weekStartOf(today));
    const workouts = await next<PlannedWorkout[]>((onData) => ports.plans.subscribeWorkouts(demoIds.athlete, week.from, week.to, onData));
    expect(workouts.length).toBeGreaterThan(0);
    expect(workouts.every((w) => w.date >= week.from && w.date <= week.to)).toBe(true);
    expect([...workouts].sort((a, b) => a.date.localeCompare(b.date))).toEqual(workouts);
  });

  it("sends an update to a live subscription when a log is created", async () => {
    const ports = createMemoryTrainingPorts(demoTrainingSeed(today, 0));
    const seen: RunLog[][] = [];
    const stop = ports.logs.subscribeLogs(demoIds.athlete, today, today, (logs) => seen.push(logs));
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(seen.at(-1)).toEqual([]);

    const created = await ports.logs.createLog({ athleteId: demoIds.athlete, date: today, distanceMetres: 5000, durationSeconds: 1500 });
    await new Promise((resolve) => setTimeout(resolve, 0));
    stop();
    expect(seen.at(-1)).toEqual([created]);
    expect(created.source).toBe("manual");
  });

  it("keeps the original of an import when the athlete edits it, and resets it", async () => {
    const seed = demoTrainingSeed(today, 0);
    const ports = createMemoryTrainingPorts(seed);
    const imported = seed.logs.find((log) => log.source === "garmin")!;
    const edited = await ports.logs.updateLog(imported.athleteId, imported.date, imported.id, { distanceMetres: 9000 });
    expect(edited.original).toEqual(imported.original);
    const restored = await ports.logs.updateLog(imported.athleteId, imported.date, imported.id, {
      distanceMetres: imported.original!.distanceMetres,
      durationSeconds: imported.original!.durationSeconds,
      zone: imported.original!.zone ?? null,
    });
    expect(restored.distanceMetres).toBe(imported.original!.distanceMetres);
    expect(restored.original).toEqual(imported.original);
  });

  it("refuses to update a run that is not there", async () => {
    const ports = createMemoryTrainingPorts();
    await expect(ports.logs.updateLog("nobody", today, "missing", { distanceMetres: 1 })).rejects.toThrow("not found");
  });

  it("finds a workout by id, whatever its date", async () => {
    const seed = demoTrainingSeed(today, 0);
    const ports = createMemoryTrainingPorts(seed);
    const target = seed.workouts[5];
    expect(await ports.plans.getWorkout(demoIds.athlete, target.id)).toEqual(target);
    expect(await ports.plans.getWorkout(demoIds.athlete, "nope")).toBeNull();
  });

  it("gives the owner's plan, and no plan to anyone else", async () => {
    const seed = demoTrainingSeed(today, 0);
    const ports = createMemoryTrainingPorts(seed);
    expect(await ports.plans.getPlan(demoIds.athlete)).toEqual(seed.plan);
    expect(await ports.plans.getPlan("someone-else")).toBeNull();
    expect(await createMemoryTrainingPorts().plans.getPlan(demoIds.athlete)).toBeNull();
  });

  it("saves the plan in place, and makes the owner's workouts the ones saved", async () => {
    const seed = demoTrainingSeed(today, 0);
    const ports = createMemoryTrainingPorts(seed);
    const plan = seed.plan!;
    const workouts = seed.workouts.map(({ athleteId: _athlete, ...workout }) => workout);
    const saved = await ports.planEdit.save({
      startDate: plan.startDate,
      endDate: plan.endDate,
      description: "Shorter.",
      workouts: workouts.slice(0, 3),
    });
    // Every run matched to a workout that was left out loses its match.
    const keptIds = new Set(workouts.slice(0, 3).map((w) => w.id));
    const matchedToLeftOut = seed.logs.filter((log) => log.plannedWorkoutId !== undefined && !keptIds.has(log.plannedWorkoutId)).length;
    expect(saved).toMatchObject({ workoutCount: 3, clearedRunCount: matchedToLeftOut });
    expect(await ports.plans.getPlan(demoIds.athlete)).toMatchObject({ description: "Shorter.", createdAt: plan.createdAt, startDate: plan.startDate });
    const week = await next<PlannedWorkout[]>((onData) => ports.plans.subscribeWorkouts(demoIds.athlete, plan.startDate, plan.endDate, onData));
    expect(week.map((w) => w.id).sort()).toEqual(workouts.slice(0, 3).map((w) => w.id).sort());
  });

  it("clears the match of a run whose planned workout is removed, and keeps the run", async () => {
    const seed = demoTrainingSeed(today, 0);
    const ports = createMemoryTrainingPorts(seed);
    const matched = seed.logs.find((log) => log.plannedWorkoutId !== undefined && log.matchedBy !== undefined)!;
    const plan = seed.plan!;
    const kept = seed.workouts.filter((w) => w.id !== matched.plannedWorkoutId).map(({ athleteId: _athlete, ...workout }) => workout);
    const result = await ports.planEdit.save({ startDate: plan.startDate, endDate: plan.endDate, workouts: kept });
    expect(result.clearedRunCount).toBe(1);
    const [run] = await next<RunLog[]>((onData) => ports.logs.subscribeLogs(demoIds.athlete, matched.date, matched.date, onData));
    expect(run).toMatchObject({ id: matched.id, distanceMetres: matched.distanceMetres });
    expect(run).not.toHaveProperty("plannedWorkoutId");
    expect(run).not.toHaveProperty("matchedBy");
  });

  it("creates the plan when none is saved yet, and refuses a workout outside its dates", async () => {
    const ports = createMemoryTrainingPorts();
    await expect(
      ports.planEdit.save({ startDate: "2027-01-04", endDate: "2027-01-10", workouts: [{ date: "2027-02-01", title: "Easy", type: "easy" }] }),
    ).rejects.toThrow(RangeError);
    await ports.planEdit.save({ startDate: "2027-01-04", endDate: "2027-01-10", workouts: [{ date: "2027-01-05", title: "Easy", type: "easy" }] });
    expect(await ports.plans.getPlan("owner")).toMatchObject({ startDate: "2027-01-04", endDate: "2027-01-10" });
  });
});

describe("strength sessions in the memory ports (D-123)", () => {
  const ath = "athlete-1";

  it("creates, lists in range, edits and deletes a session, apart from runs", async () => {
    const ports = createMemoryTrainingPorts();
    const created = await ports.strength.create({ athleteId: ath, date: "2026-12-15", durationSeconds: 2700, name: "Legs" });
    expect(created).toMatchObject({ source: "manual", durationSeconds: 2700, name: "Legs" });

    const inRange = await next<StrengthSession[]>((onData) => ports.strength.subscribe(ath, "2026-12-14", "2026-12-20", onData));
    expect(inRange).toHaveLength(1);
    const outOfRange = await next<StrengthSession[]>((onData) => ports.strength.subscribe(ath, "2026-12-21", "2026-12-27", onData));
    expect(outOfRange).toHaveLength(0);
    // Never in the run logs.
    const runs = await next<RunLog[]>((onData) => ports.logs.subscribeLogs(ath, "2026-12-14", "2026-12-20", onData));
    expect(runs).toHaveLength(0);

    const edited = await ports.strength.update(ath, "2026-12-15", created.id, { durationSeconds: 3000, name: null });
    expect(edited.durationSeconds).toBe(3000);
    expect(edited).not.toHaveProperty("name");

    await ports.strength.delete(ath, "2026-12-15", created.id);
    expect(await next<StrengthSession[]>((onData) => ports.strength.subscribe(ath, "2026-12-14", "2026-12-20", onData))).toHaveLength(0);
  });

  it("refuses to edit a session that is not there, or one that came from Garmin", async () => {
    const garmin: StrengthSession = { id: "g1", athleteId: ath, date: "2026-12-15", source: "garmin", externalId: "9", durationSeconds: 2000, createdAt: 1, updatedAt: 1 };
    const ports = createMemoryTrainingPorts({ strength: [garmin] });
    await expect(ports.strength.update(ath, "2026-12-15", "nope", { durationSeconds: 5 })).rejects.toThrow(/not found/);
    await expect(ports.strength.update(ath, "2026-12-15", "g1", { durationSeconds: 5 })).rejects.toThrow(/Garmin/);
  });

  it("gives the demo athlete strength workouts, and sessions for the past ones", () => {
    const seed = demoTrainingSeed(today, 0);
    expect(seed.workouts.some((w) => w.type === "strength")).toBe(true);
    expect(seed.strength.length).toBeGreaterThan(0);
    expect(seed.strength.every((s) => seed.workouts.some((w) => w.type === "strength" && w.date === s.date))).toBe(true);
    // Runs are still only runs: no strength workout got a run log.
    const strengthDates = new Set(seed.workouts.filter((w) => w.type === "strength").map((w) => w.date));
    expect(seed.logs.every((log) => !strengthDates.has(log.date) || seed.workouts.some((w) => w.date === log.date && w.type !== "strength" && w.type !== "rest"))).toBe(true);
  });
});
