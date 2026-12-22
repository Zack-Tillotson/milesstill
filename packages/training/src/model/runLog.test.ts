import { describe, expect, it } from "vitest";
import { applyImport, editRunLog, isEdited, linkManualLog, newRunLog, resetPatch } from "./runLog";
import type { ImportedActivity, PlannedWorkout, RunLog } from "./records";

const now = 1_000;

const garminLog = (): RunLog => ({
  id: "g1",
  athleteId: "a",
  date: "2026-12-19",
  source: "garmin",
  plannedWorkoutId: "sat",
  matchedBy: "auto",
  distanceMetres: 10000,
  durationSeconds: 3120,
  zone: 2,
  externalId: "ext-1",
  original: { distanceMetres: 10420, durationSeconds: 3150, zone: 2 },
  createdAt: 0,
  updatedAt: 0,
});

/** The same import, not yet edited: the current values are the original ones. */
const untouchedLog = (): RunLog => ({
  ...garminLog(),
  distanceMetres: 10420,
  durationSeconds: 3150,
  original: { distanceMetres: 10420, durationSeconds: 3150, zone: 2 },
});

describe("newRunLog", () => {
  it("builds a manual log with no optional fields it was not given", () => {
    const log = newRunLog({ athleteId: "a", date: "2026-12-20", distanceMetres: 8000, durationSeconds: 2640 }, "L1", now);
    expect(log).toEqual({
      id: "L1",
      athleteId: "a",
      date: "2026-12-20",
      source: "manual",
      distanceMetres: 8000,
      durationSeconds: 2640,
      createdAt: now,
      updatedAt: now,
    });
    expect(Object.keys(log)).not.toContain("zone");
    expect(Object.values(log)).not.toContain(undefined);
  });

  it("keeps the plan link, zone, feeling and a trimmed comment", () => {
    const log = newRunLog(
      {
        athleteId: "a",
        date: "2026-12-20",
        plannedWorkoutId: "sun",
        matchedBy: "athlete",
        distanceMetres: 18000,
        durationSeconds: 6000,
        zone: 2,
        feeling: 7,
        comment: "  Good.  ",
      },
      "L2",
      now,
    );
    expect(log).toMatchObject({ plannedWorkoutId: "sun", matchedBy: "athlete", zone: 2, feeling: 7, comment: "Good." });
  });

  it("drops an empty comment and refuses negative metrics", () => {
    expect(newRunLog({ athleteId: "a", date: "2026-12-20", distanceMetres: 1, durationSeconds: 1, comment: "   " }, "L", now)).not.toHaveProperty("comment");
    expect(() => newRunLog({ athleteId: "a", date: "2026-12-20", distanceMetres: -1, durationSeconds: 1 }, "L", now)).toThrow(RangeError);
  });
});

describe("editRunLog", () => {
  it("keeps the original of an import when the athlete edits it", () => {
    const edited = editRunLog(garminLog(), { distanceMetres: 9800, comment: "Shorter than planned." }, now);
    expect(edited.distanceMetres).toBe(9800);
    expect(edited.comment).toBe("Shorter than planned.");
    expect(edited.original).toEqual({ distanceMetres: 10420, durationSeconds: 3150, zone: 2 });
    expect(edited.updatedAt).toBe(now);
  });

  it("sets an original on an import that has none, from the values before the edit", () => {
    const log: RunLog = { ...garminLog(), original: undefined };
    const edited = editRunLog(log, { durationSeconds: 3000 }, now);
    expect(edited.original).toEqual({ distanceMetres: 10000, durationSeconds: 3120, zone: 2 });
  });

  it("never gives a manual log an original", () => {
    const manual = newRunLog({ athleteId: "a", date: "2026-12-20", distanceMetres: 8000, durationSeconds: 2640 }, "M", now);
    expect(editRunLog(manual, { distanceMetres: 8100 }, now).original).toBeUndefined();
  });

  it("clears an optional field when the patch sets it to null", () => {
    const edited = editRunLog(garminLog(), { zone: null, plannedWorkoutId: null, matchedBy: "athlete" }, now);
    expect(edited).not.toHaveProperty("zone");
    expect(edited).not.toHaveProperty("plannedWorkoutId");
    expect(edited.matchedBy).toBe("athlete");
  });

  it("refuses an edit that leaves invalid metrics", () => {
    expect(() => editRunLog(garminLog(), { distanceMetres: -5 }, now)).toThrow(RangeError);
  });
});

describe("resetPatch and isEdited", () => {
  it("puts an import's values back", () => {
    const edited = editRunLog(garminLog(), { distanceMetres: 9800, zone: null }, now);
    expect(isEdited(edited)).toBe(true);
    const patch = resetPatch(edited);
    expect(patch).toEqual({ distanceMetres: 10420, durationSeconds: 3150, zone: 2 });
    const restored = editRunLog(edited, patch ?? {}, now);
    expect(restored.distanceMetres).toBe(10420);
    expect(isEdited(restored)).toBe(false);
    expect(restored.original).toEqual(edited.original);
  });

  it("has nothing to reset to for a manual log, and no edit to show", () => {
    const manual = newRunLog({ athleteId: "a", date: "2026-12-20", distanceMetres: 8000, durationSeconds: 2640 }, "M", now);
    expect(resetPatch(manual)).toBeNull();
    expect(isEdited(manual)).toBe(false);
    expect(isEdited(untouchedLog())).toBe(false);
    expect(isEdited(garminLog())).toBe(true);
  });
});

describe("applyImport", () => {
  const sat: PlannedWorkout = { id: "sat", planId: "p", athleteId: "a", date: "2026-12-19", title: "Long", type: "long", distanceMetres: 18000 };
  const activity: ImportedActivity = {
    externalId: "ext-9",
    startTime: 1,
    date: "2026-12-19",
    distanceMetres: 18100,
    durationSeconds: 6100,
    zoneSeconds: [0, 0, 100, 5000, 0],
  };

  it("creates a Garmin log with its values as the original and the match", () => {
    const log = applyImport(undefined, { athleteId: "a", id: "new", activity, workouts: [sat], now });
    expect(log).toMatchObject({
      source: "garmin",
      date: "2026-12-19",
      distanceMetres: 18100,
      zone: 4,
      externalId: "ext-9",
      plannedWorkoutId: "sat",
      matchedBy: "auto",
      original: { distanceMetres: 18100, durationSeconds: 6100, zone: 4, startTime: 1 },
    });
  });

  it("updates an unedited log from the import, and refreshes its original so it does not read as edited", () => {
    const existing = untouchedLog();
    const next = applyImport(existing, { athleteId: "a", id: "g1", activity, workouts: [sat], now });
    expect(next.distanceMetres).toBe(18100);
    expect(next.original).toMatchObject({ distanceMetres: 18100, durationSeconds: 6100 });
    expect(isEdited(next)).toBe(false);
  });

  it("keeps the athlete's edits and feeling on a re-import", () => {
    const existing = { ...editRunLog(garminLog(), { distanceMetres: 9800 }, now), feeling: 6 as const, comment: "Felt flat." };
    const next = applyImport(existing, { athleteId: "a", id: "g1", activity, workouts: [sat], now });
    expect(next.distanceMetres).toBe(9800);
    expect(next.feeling).toBe(6);
    expect(next.comment).toBe("Felt flat.");
    expect(next.original).toEqual(existing.original);
  });

  it("never changes an athlete's own match on a re-import", () => {
    const existing: RunLog = { ...garminLog(), plannedWorkoutId: undefined, matchedBy: "athlete" };
    const next = applyImport(existing, { athleteId: "a", id: "g1", activity, workouts: [sat], now });
    expect(next.matchedBy).toBe("athlete");
    expect(next).not.toHaveProperty("plannedWorkoutId");
  });
});

describe("linkManualLog", () => {
  const sat: PlannedWorkout = { id: "sat", planId: "p", athleteId: "a", date: "2026-12-19", title: "Long", type: "long", distanceMetres: 18000 };
  const activity: ImportedActivity = { externalId: "ext-9", startTime: 7, date: "2026-12-19", distanceMetres: 18100, durationSeconds: 6100, zoneSeconds: [0, 0, 100, 5000, 0] };
  const manual: RunLog = {
    id: "m1",
    athleteId: "a",
    date: "2026-12-19",
    source: "manual",
    plannedWorkoutId: "sat",
    matchedBy: "athlete",
    distanceMetres: 18000,
    durationSeconds: 6000,
    zone: 3,
    feeling: 6,
    comment: "Felt fine.",
    createdAt: 1,
    updatedAt: 1,
  };

  it("makes the manual run a Garmin run, with the activity's figures as the original", () => {
    const linked = linkManualLog(manual, { activity, workouts: [sat], now });
    expect(linked).toMatchObject({ id: "m1", source: "garmin", externalId: "ext-9", updatedAt: now, createdAt: 1 });
    expect(linked.original).toEqual({ distanceMetres: 18100, durationSeconds: 6100, zone: 4, startTime: 7 });
  });

  it("keeps the athlete's own figures, so a run that differs from Garmin shows as edited and can be reset", () => {
    const linked = linkManualLog(manual, { activity, workouts: [sat], now });
    expect(linked).toMatchObject({ distanceMetres: 18000, durationSeconds: 6000, zone: 3 });
    expect(isEdited(linked)).toBe(true);
    const same = linkManualLog({ ...manual, distanceMetres: 18100, durationSeconds: 6100, zone: 4 }, { activity, workouts: [sat], now });
    expect(isEdited(same)).toBe(false);
  });

  it("keeps the comment, the feeling and the workout the athlete chose", () => {
    const linked = linkManualLog(manual, { activity, workouts: [sat, { ...sat, id: "other", distanceMetres: 18100 }], now });
    expect(linked).toMatchObject({ comment: "Felt fine.", feeling: 6, plannedWorkoutId: "sat", matchedBy: "athlete" });
  });

  it("matches a manual run that had no workout, by the usual rule", () => {
    const { plannedWorkoutId: _planned, matchedBy: _by, ...unplanned } = manual;
    expect(linkManualLog(unplanned, { activity, workouts: [sat], now })).toMatchObject({ plannedWorkoutId: "sat", matchedBy: "auto" });
    expect(linkManualLog(unplanned, { activity, workouts: [], now })).not.toHaveProperty("plannedWorkoutId");
  });
});

