import { describe, expect, it } from "vitest";
import { createMemoryTrainingPorts } from "./memoryTraining";
import { demoIds, demoTrainingSeed } from "./demo";
import { isEdited } from "../model/runLog";
import { weekRange, weekStartOf } from "../model/week";
import type { PlannedWorkout, RunLog } from "../model/records";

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
