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

  it("gives the athlete one 12-week plan that covers today", () => {
    const [plan] = seed.plans;
    expect(seed.plans).toHaveLength(1);
    expect(plan.athleteId).toBe(demoIds.athlete);
    expect(plan.startDate <= today && today <= plan.endDate).toBe(true);
    const weeks = (Date.parse(`${plan.endDate}T00:00:00Z`) - Date.parse(`${plan.startDate}T00:00:00Z`) + 86_400_000) / (7 * 86_400_000);
    expect(weeks).toBe(12);
  });

  it("has workouts in the week of today, including rest days, and every workout is inside the plan", () => {
    const plan = seed.plans[0];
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

  it("gives the plan that covers today as the active plan", async () => {
    const ports = createMemoryTrainingPorts(demoTrainingSeed(today, 0));
    expect((await ports.plans.getActivePlan(demoIds.athlete))?.name).toBe("Marathon build, 12 weeks");
    expect(await ports.plans.getActivePlan("someone-else")).toBeNull();
  });

  it("saves a draft, lists it for its coach, and assigns it to an athlete with its workouts", async () => {
    const ports = createMemoryTrainingPorts({ coachId: demoIds.coach });
    const saved = await ports.authoring.saveDraft({
      athleteId: demoIds.secondAthlete,
      plan: { name: "Short plan", startDate: "2027-01-04", endDate: "2027-01-10" },
      workouts: [{ date: "2027-01-05", title: "Easy", type: "easy", distanceMetres: 5000 }],
    });
    expect(saved.workoutCount).toBe(1);
    expect((await ports.authoring.listDrafts(demoIds.coach)).map((d) => d.plan.id)).toEqual([saved.planId]);
    expect(await ports.authoring.listDrafts("another-coach")).toEqual([]);

    const assigned = await ports.authoring.assign(saved.planId, demoIds.secondAthlete);
    expect(assigned.workoutCount).toBe(1);
    expect((await ports.authoring.listAssigned(demoIds.secondAthlete)).map((p) => p.id)).toEqual([saved.planId]);
    const workouts = await next<PlannedWorkout[]>((onData) => ports.plans.subscribeWorkouts(demoIds.secondAthlete, "2027-01-04", "2027-01-10", onData));
    expect(workouts.map((w) => w.title)).toEqual(["Easy"]);
  });

  it("refuses to assign a plan that is not a draft of the coach", async () => {
    const ports = createMemoryTrainingPorts({ coachId: demoIds.coach });
    await expect(ports.authoring.assign("missing", demoIds.athlete)).rejects.toThrow("not a draft");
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
