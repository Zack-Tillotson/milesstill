import { describe, expect, it } from "vitest";
import type { PlannedWorkout, RunLog } from "./records";
import { foldEarlier, isStrengthEntry, weekEntries } from "./weekList";
import { weekDays } from "./week";

const DAYS = weekDays("2027-01-04"); // Monday to Sunday
const TODAY = "2027-01-06"; // Wednesday

function workout(id: string, date: string, type: PlannedWorkout["type"] = "easy"): PlannedWorkout {
  return { id, athleteId: "a", date, title: id, type };
}
function log(id: string, date: string): RunLog {
  return { id, athleteId: "a", date, source: "manual", distanceMetres: 5000, durationSeconds: 1500, createdAt: 1, updatedAt: 1 };
}

describe("weekEntries", () => {
  it("lists the workouts in date order, and leaves out days with nothing", () => {
    const entries = weekEntries([workout("fri", "2027-01-08"), workout("mon", "2027-01-04")], [], DAYS, TODAY);
    expect(entries.map((e) => e.key)).toEqual(["mon", "fri"]);
  });

  it("marks a past workout with no run as missed, a future one as planned, and today as today", () => {
    const entries = weekEntries([workout("mon", "2027-01-04"), workout("wed", "2027-01-06"), workout("fri", "2027-01-08")], [], DAYS, TODAY);
    expect(entries.map((e) => e.status)).toEqual(["missed", "today", "planned"]);
  });

  it("attaches the day's logged run to the workout and marks it done", () => {
    const [entry] = weekEntries([workout("mon", "2027-01-04")], [log("l1", "2027-01-04")], DAYS, TODAY);
    expect(entry.status).toBe("done");
    expect(entry.logs.map((l) => l.id)).toEqual(["l1"]);
  });

  it("shows a rest workout as rest, even today, until a run is logged", () => {
    expect(weekEntries([workout("rest", TODAY, "rest")], [], DAYS, TODAY)[0].status).toBe("rest");
    expect(weekEntries([workout("rest", TODAY, "rest")], [log("l1", TODAY)], DAYS, TODAY)[0].status).toBe("done");
  });

  it("treats cross training as a workout that can be missed", () => {
    const [entry] = weekEntries([workout("x", "2027-01-04", "cross")], [], DAYS, TODAY);
    expect(entry.status).toBe("missed");
  });

  it("makes a run logged on a day with no workout its own entry", () => {
    const entries = weekEntries([workout("mon", "2027-01-04")], [log("extra", "2027-01-05")], DAYS, TODAY);
    expect(entries.map((e) => [e.key, e.workout?.id ?? null, e.status])).toEqual([
      ["mon", "mon", "missed"],
      ["run-2027-01-05", null, "done"],
    ]);
  });

  it("gives the day's logs to the first of two workouts only", () => {
    const entries = weekEntries([workout("a", "2027-01-04"), workout("b", "2027-01-04")], [log("l1", "2027-01-04")], DAYS, TODAY);
    expect(entries.map((e) => e.logs.length)).toEqual([1, 0]);
  });

  it("is empty for a week with nothing in it", () => {
    expect(weekEntries([], [], DAYS, TODAY)).toEqual([]);
  });
});

describe("weekEntries with strength sessions (D-123)", () => {
  const session = (id: string, date: string) => ({ id, athleteId: "a", date, source: "manual" as const, durationSeconds: 2700, createdAt: 1, updatedAt: 1 });

  it("marks a strength workout done by a session on its day, and missed without one", () => {
    const entries = weekEntries([workout("lift-mon", "2027-01-04", "strength"), workout("lift-tue", "2027-01-05", "strength")], [], DAYS, TODAY, [session("s1", "2027-01-04")]);
    expect(entries.map((e) => [e.key, e.status])).toEqual([["lift-mon", "done"], ["lift-tue", "missed"]]);
    expect(entries[0].sessions).toHaveLength(1);
  });

  it("never lets a run complete a strength workout, or a session complete a run", () => {
    const entries = weekEntries([workout("lift", "2027-01-04", "strength"), workout("easy", "2027-01-05")], [log("l1", "2027-01-04")], DAYS, TODAY, [session("s1", "2027-01-05")]);
    const byKey = Object.fromEntries(entries.map((e) => [e.key, e.status]));
    expect(byKey.lift).toBe("missed");
    expect(byKey.easy).toBe("missed");
  });

  it("gives a session on a day with no workout its own entry", () => {
    const entries = weekEntries([], [], DAYS, TODAY, [session("s1", "2027-01-05")]);
    expect(entries).toHaveLength(1);
    expect(entries[0]).toMatchObject({ workout: null, logs: [], status: "done" });
    expect(isStrengthEntry(entries[0])).toBe(true);
  });

  it("keeps a run and a session on the same day as two entries", () => {
    const entries = weekEntries([workout("easy", "2027-01-05")], [log("l1", "2027-01-05")], DAYS, TODAY, [session("s1", "2027-01-05")]);
    expect(entries).toHaveLength(2);
    expect(entries.filter(isStrengthEntry)).toHaveLength(1);
  });
});

describe("foldEarlier", () => {
  it("folds the days before today and counts what was done and missed among them", () => {
    const entries = weekEntries([workout("mon", "2027-01-04"), workout("tue", "2027-01-05"), workout("wed", "2027-01-06"), workout("thu", "2027-01-07")], [log("l1", "2027-01-04")], DAYS, TODAY);
    const folded = foldEarlier(entries, TODAY);
    expect(folded.earlier.map((e) => e.key)).toEqual(["mon", "tue"]);
    expect(folded.upcoming.map((e) => e.key)).toEqual(["wed", "thu"]);
    expect(folded.done).toBe(1);
    expect(folded.missed).toBe(1);
  });

  it("folds nothing on a week that is all ahead", () => {
    const folded = foldEarlier(weekEntries([workout("mon", "2027-01-04")], [], DAYS, "2026-12-30"), "2026-12-30");
    expect(folded.earlier).toHaveLength(0);
    expect(folded.upcoming).toHaveLength(1);
  });
});
