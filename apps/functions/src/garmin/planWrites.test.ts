import { describe, expect, it } from "vitest";
import { toImportedActivity, type GarminImportedActivity } from "@milesstill/garmin/source";
import type { PlannedWorkout, RunLog } from "@milesstill/training/model";
import { applyImport, editRunLog } from "@milesstill/training/model";
import { loadActivityFixture, type FakeActivity } from "../lib/testing";
import { planImportWrites, sameLog, type KnownLog } from "./planWrites";

const ATHLETE = "ath";
const NOW = Date.UTC(2026, 11, 20, 12);
const LATER = NOW + 3_600_000;

let counter = 0;
const newId = () => `log-${++counter}`;

function running(fixture: FakeActivity[]): GarminImportedActivity[] {
  return fixture
    .filter((activity) => activity.activityType.typeKey === "running" || activity.activityType.typeKey === "trail_running")
    .map((activity) => toImportedActivity(activity as never))
    .filter((activity): activity is GarminImportedActivity => activity !== null);
}

const easy = (date: string): PlannedWorkout => ({ id: "w-easy", planId: "p", athleteId: ATHLETE, date: date as PlannedWorkout["date"], title: "Easy", type: "easy", distanceMetres: 10000 });

function knownFrom(activity: GarminImportedActivity, id: string, now = NOW): KnownLog {
  const log = applyImport(undefined, { athleteId: ATHLETE, id, activity, workouts: [], now });
  return { id, date: log.date, log };
}

describe("planImportWrites with the Garmin fixture", () => {
  it("creates a Garmin log for each running activity, with its import as the original", async () => {
    const activities = running(await loadActivityFixture());
    const plan = planImportWrites({ athleteId: ATHLETE, activities, known: new Map(), workoutsByDate: { "2026-12-18": [easy("2026-12-18")] }, now: NOW, newId });

    expect(plan.created.map((log) => log.externalId)).toEqual(["21000000001", "21000000003", "21000000004", "21000000005"]);
    expect(plan.updated).toBe(0);
    const morning = plan.created.find((log) => log.externalId === "21000000001") as RunLog;
    expect(morning).toMatchObject({
      source: "garmin",
      date: "2026-12-18",
      distanceMetres: 10234.56,
      durationSeconds: 3012.4,
      zone: 2,
      plannedWorkoutId: "w-easy",
      matchedBy: "auto",
      original: { distanceMetres: 10234.56, durationSeconds: 3012.4, zone: 2 },
    });
    expect(Object.keys(plan.writes).every((path) => path.startsWith(`logs/${ATHLETE}/`))).toBe(true);
    expect(Object.keys(plan.writes)).toHaveLength(4);
  });

  it("leaves the zone out when Garmin sent no heart-rate data for the run", async () => {
    const activities = running(await loadActivityFixture());
    const plan = planImportWrites({ athleteId: ATHLETE, activities, known: new Map(), workoutsByDate: {}, now: NOW, newId });
    const trail = plan.created.find((log) => log.externalId === "21000000004") as RunLog;
    expect(trail).not.toHaveProperty("zone");
    expect(trail).not.toHaveProperty("plannedWorkoutId");
    expect(trail.original?.zone).toBeUndefined();
  });

  it("writes nothing for a repeat import with nothing changed", async () => {
    const activities = running(await loadActivityFixture());
    const known = new Map(activities.map((activity, i) => [activity.externalId, knownFrom(activity, `k${i}`)]));
    const plan = planImportWrites({ athleteId: ATHLETE, activities, known, workoutsByDate: {}, now: LATER, newId });
    expect(plan.created).toEqual([]);
    expect(plan.updated).toBe(0);
    expect(plan.writes).toEqual({});
  });

  it("refreshes an unedited log from Garmin, original included, so it does not read as edited", () => {
    const activity = { externalId: "e1", startTime: 1, date: "2026-12-18", distanceMetres: 5000, durationSeconds: 1500 } as GarminImportedActivity;
    const existing = knownFrom(activity, "k1");
    const revised = { ...activity, distanceMetres: 5010 } as GarminImportedActivity;
    const plan = planImportWrites({ athleteId: ATHLETE, activities: [revised], known: new Map([["e1", existing]]), workoutsByDate: {}, now: LATER, newId });
    expect(plan.updated).toBe(1);
    const written = plan.writes[`logs/${ATHLETE}/2026-12-18/k1`];
    expect(written.distanceMetres).toBe(5010);
    expect(written.original).toMatchObject({ distanceMetres: 5010 });
  });

  it("keeps an edited log as the athlete left it when Garmin's values change", () => {
    const activity = { externalId: "e1", startTime: 1, date: "2026-12-18", distanceMetres: 5000, durationSeconds: 1500 } as GarminImportedActivity;
    const edited = editRunLog(knownFrom(activity, "k1").log, { distanceMetres: 4800 }, NOW);
    const revised = { ...activity, distanceMetres: 5010, durationSeconds: 1520 } as GarminImportedActivity;
    const plan = planImportWrites({
      athleteId: ATHLETE,
      activities: [revised],
      known: new Map([["e1", { id: "k1", date: "2026-12-18", log: edited }]]),
      workoutsByDate: {},
      now: LATER,
      newId,
    });
    // An edited log keeps every import-owned value (applyImport freezes them once any of them is edited), so
    // nothing changes and nothing is written.
    expect(plan.writes).toEqual({});
    expect(plan.updated).toBe(0);
  });

  it("keeps the athlete's own match when a repeat import would choose another run", () => {
    const activity = { externalId: "e1", startTime: 1, date: "2026-12-18", distanceMetres: 5000, durationSeconds: 1500 } as GarminImportedActivity;
    const log: RunLog = { ...knownFrom(activity, "k1").log, matchedBy: "athlete" };
    const plan = planImportWrites({
      athleteId: ATHLETE,
      activities: [activity],
      known: new Map([["e1", { id: "k1", date: "2026-12-18", log }]]),
      workoutsByDate: { "2026-12-18": [easy("2026-12-18")] },
      now: LATER,
      newId,
    });
    expect(plan.writes).toEqual({});
  });

  it("creates one log for an activity that appears twice in the batch", () => {
    const activity = { externalId: "dup", startTime: 1, date: "2026-12-18", distanceMetres: 5000, durationSeconds: 1500 } as GarminImportedActivity;
    const plan = planImportWrites({ athleteId: ATHLETE, activities: [activity, activity], known: new Map(), workoutsByDate: {}, now: NOW, newId });
    expect(plan.created).toHaveLength(1);
  });
});

describe("sameLog", () => {
  it("ignores updatedAt and key order, and treats missing and undefined alike", () => {
    const a: RunLog = { id: "x", athleteId: ATHLETE, date: "2026-12-18", source: "manual", distanceMetres: 1, durationSeconds: 2, createdAt: 1, updatedAt: 1 };
    const b = { updatedAt: 9, createdAt: 1, durationSeconds: 2, distanceMetres: 1, source: "manual", date: "2026-12-18", athleteId: ATHLETE, id: "x", zone: undefined } as RunLog;
    expect(sameLog(a, b)).toBe(true);
    expect(sameLog(a, { ...b, distanceMetres: 2 })).toBe(false);
  });
});

describe("planImportWrites taking over a manual log (D-118)", () => {
  const activity = (externalId: string, date: string, meters: number): GarminImportedActivity =>
    ({ externalId, startTime: 1, date, distanceMetres: meters, durationSeconds: Math.round(meters * 0.33), zoneSeconds: [0, 0, 100, 5000, 0] }) as GarminImportedActivity;
  const manualLog = (id: string, date: string, extra: Partial<RunLog> = {}): KnownLog => ({
    id,
    date: date as KnownLog["date"],
    log: { id, athleteId: ATHLETE, date: date as RunLog["date"], source: "manual", distanceMetres: 9800, durationSeconds: 3300, comment: "Felt good.", createdAt: 1, updatedAt: 1, ...extra },
  });
  const plan = (activities: GarminImportedActivity[], manual: KnownLog[], workoutsByDate = {}) =>
    planImportWrites({ athleteId: ATHLETE, activities, known: new Map(), manual, workoutsByDate, now: NOW, newId });

  it("makes the manual log a Garmin log instead of adding a second run", () => {
    const result = plan([activity("g1", "2026-12-18", 10000)], [manualLog("m1", "2026-12-18", { plannedWorkoutId: "w-easy", matchedBy: "athlete" })], { "2026-12-18": [easy("2026-12-18")] });
    expect(result.created).toEqual([]);
    expect(result.updated).toBe(1);
    expect(result.linked).toBe(1);
    const written = result.writes[`logs/${ATHLETE}/2026-12-18/m1`];
    expect(written).toMatchObject({ id: "m1", source: "garmin", externalId: "g1", distanceMetres: 9800, comment: "Felt good.", plannedWorkoutId: "w-easy" });
    expect(written.original).toMatchObject({ distanceMetres: 10000, zone: 4 });
    expect(Object.keys(result.writes)).toEqual([`logs/${ATHLETE}/2026-12-18/m1`]);
  });

  it("takes over the only manual run of the day when the distance is about the same, with no workout planned", () => {
    const result = plan([activity("g1", "2026-12-18", 10000)], [manualLog("m1", "2026-12-18")]);
    expect(result.linked).toBe(1);
    expect(result.created).toEqual([]);
  });

  it("adds a new run when the manual run was a different length, so both stay", () => {
    const result = plan([activity("g1", "2026-12-18", 20000)], [manualLog("m1", "2026-12-18")]);
    expect(result.linked).toBe(0);
    expect(result.created).toHaveLength(1);
    expect(result.writes[`logs/${ATHLETE}/2026-12-18/m1`]).toBeUndefined();
  });

  it("takes each manual log once: a second activity that day is a new run", () => {
    const result = plan([activity("g1", "2026-12-18", 10000), activity("g2", "2026-12-18", 10100)], [manualLog("m1", "2026-12-18", { plannedWorkoutId: "w-easy" })], { "2026-12-18": [easy("2026-12-18")] });
    expect(result.linked).toBe(1);
    expect(result.created).toHaveLength(1);
  });

  it("leaves a manual log on another day alone", () => {
    const result = plan([activity("g1", "2026-12-18", 10000)], [manualLog("m1", "2026-12-17")]);
    expect(result.linked).toBe(0);
    expect(result.created).toHaveLength(1);
  });

  it("does nothing different when there is no manual log", () => {
    const result = plan([activity("g1", "2026-12-18", 10000)], []);
    expect(result).toMatchObject({ linked: 0, updated: 0 });
    expect(result.created).toHaveLength(1);
  });
});

