import { describe, expect, it } from "vitest";
import { dayStatusFor, weekStatusFor } from "./status";
import type { PlannedWorkout, RunLog } from "./records";

const workout = (date: string, type: PlannedWorkout["type"] = "easy"): PlannedWorkout => ({
  id: `${date}-${type}`,
  planId: "p",
  athleteId: "a",
  date,
  title: type,
  type,
});

const log = (date: string): RunLog => ({
  id: `log-${date}`,
  athleteId: "a",
  date,
  source: "manual",
  distanceMetres: 8000,
  durationSeconds: 2600,
  createdAt: 0,
  updatedAt: 0,
});

const today = "2026-12-20";

describe("dayStatusFor", () => {
  it("is done when a run is logged on the day, whatever the day", () => {
    expect(dayStatusFor("2026-12-16", [workout("2026-12-16")], [log("2026-12-16")], today)).toBe("done");
    expect(dayStatusFor("2026-12-22", [workout("2026-12-22")], [log("2026-12-22")], today)).toBe("done");
  });

  it("is missed for a past run with no log", () => {
    expect(dayStatusFor("2026-12-16", [workout("2026-12-16")], [], today)).toBe("missed");
  });

  it("is planned for a future run", () => {
    expect(dayStatusFor("2026-12-22", [workout("2026-12-22")], [], today)).toBe("planned");
  });

  it("is today on today's date until a run is logged", () => {
    expect(dayStatusFor(today, [workout(today)], [], today)).toBe("today");
    expect(dayStatusFor(today, [], [], today)).toBe("today");
  });

  it("is rest for a rest workout, or a day with no run planned", () => {
    expect(dayStatusFor("2026-12-17", [workout("2026-12-17", "rest")], [], today)).toBe("rest");
    expect(dayStatusFor("2026-12-17", [], [], today)).toBe("rest");
    expect(dayStatusFor("2026-12-18", [], [], today)).toBe("rest");
  });
});

describe("weekStatusFor", () => {
  it("covers the week that contains today by default", () => {
    const statuses = weekStatusFor([workout("2026-12-15")], [log("2026-12-15")], today);
    expect(Object.keys(statuses)).toEqual(["2026-12-14", "2026-12-15", "2026-12-16", "2026-12-17", "2026-12-18", "2026-12-19", "2026-12-20"]);
    expect(statuses["2026-12-15"]).toBe("done");
    expect(statuses["2026-12-14"]).toBe("rest");
    expect(statuses["2026-12-20"]).toBe("today");
  });

  it("uses the days given", () => {
    const statuses = weekStatusFor([workout("2026-12-22")], [], today, ["2026-12-22"]);
    expect(statuses).toEqual({ "2026-12-22": "planned" });
  });
});

describe("strength workouts (D-123)", () => {
  const sessionOn = (date: string) => ({ date });

  it("reads a strength-only day from its sessions, not from runs", () => {
    const w = [workout("2026-12-16", "strength"), workout("2026-12-22", "strength")];
    expect(dayStatusFor("2026-12-16", w, [], today, [])).toBe("missed");
    expect(dayStatusFor("2026-12-16", w, [], today, [sessionOn("2026-12-16")])).toBe("done");
    expect(dayStatusFor("2026-12-22", w, [], today, [])).toBe("planned");
  });

  it("never lets a strength session complete a run", () => {
    const w = [workout("2026-12-16", "easy")];
    expect(dayStatusFor("2026-12-16", w, [], today, [sessionOn("2026-12-16")])).toBe("missed");
  });

  it("never lets a run complete a strength workout", () => {
    const w = [workout("2026-12-16", "strength")];
    expect(dayStatusFor("2026-12-16", w, [], today, [])).toBe("missed");
  });

  it("leaves a day with a run and a strength workout to the run", () => {
    const w = [workout("2026-12-16", "easy"), workout("2026-12-16", "strength")];
    expect(dayStatusFor("2026-12-16", w, [log("2026-12-16")], today, [])).toBe("done");
    expect(dayStatusFor("2026-12-16", w, [], today, [sessionOn("2026-12-16")])).toBe("missed");
  });

  it("passes the sessions to the week", () => {
    const w = [workout("2026-12-16", "strength")];
    expect(weekStatusFor(w, [], today, ["2026-12-16"], [sessionOn("2026-12-16")])["2026-12-16"]).toBe("done");
  });
});
