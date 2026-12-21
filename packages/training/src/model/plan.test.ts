import { describe, expect, it } from "vitest";
import { activePlanFor, buildPlanDraft } from "./plan";
import type { Plan } from "./records";

const plan = (id: string, startDate: string, endDate: string, updatedAt = 1): Plan => ({
  id,
  athleteId: "a",
  coachId: "c",
  name: id,
  startDate,
  endDate,
  createdAt: 0,
  updatedAt,
});

describe("activePlanFor", () => {
  it("picks the plan whose dates cover today", () => {
    const plans = [plan("old", "2026-06-01", "2026-08-30"), plan("now", "2026-12-07", "2027-02-28")];
    expect(activePlanFor(plans, "2026-12-20")?.id).toBe("now");
  });

  it("picks the latest starting plan when several cover today", () => {
    const plans = [plan("long", "2026-11-01", "2027-03-01"), plan("short", "2026-12-07", "2026-12-31")];
    expect(activePlanFor(plans, "2026-12-20")?.id).toBe("short");
  });

  it("falls back to the most recently updated plan when none covers today", () => {
    const plans = [plan("first", "2026-01-01", "2026-03-01", 5), plan("latest", "2026-06-01", "2026-08-01", 9)];
    expect(activePlanFor(plans, "2026-12-20")?.id).toBe("latest");
  });

  it("is null with no plans", () => {
    expect(activePlanFor([], "2026-12-20")).toBeNull();
  });
});

describe("buildPlanDraft", () => {
  const input = {
    athleteId: "a",
    plan: { name: "  Spring  ", description: " ", startDate: "2027-01-04", endDate: "2027-01-17" },
    workouts: [
      { id: "keep", date: "2027-01-05" as const, title: "Easy", type: "easy" as const, distanceMetres: 8000 },
      { date: "2027-01-06" as const, title: "Long", type: "long" as const, distanceMetres: 16000, notes: " Steady. " },
    ],
  };
  const options = { coachId: "c", planId: "p1", createdAt: 10, now: 20, newWorkoutId: () => "new-1" };

  it("builds the plan and its workouts keyed by id, with the athlete and plan set", () => {
    const draft = buildPlanDraft(input, options);
    expect(draft.plan).toEqual({
      id: "p1",
      athleteId: "a",
      coachId: "c",
      name: "Spring",
      startDate: "2027-01-04",
      endDate: "2027-01-17",
      createdAt: 10,
      updatedAt: 20,
    });
    expect(Object.keys(draft.workouts).sort()).toEqual(["keep", "new-1"]);
    expect(draft.workouts["new-1"]).toEqual({
      id: "new-1",
      planId: "p1",
      athleteId: "a",
      date: "2027-01-06",
      title: "Long",
      type: "long",
      distanceMetres: 16000,
      notes: "Steady.",
    });
  });

  it("refuses a workout outside the plan, an unknown type, a blank title, or a bad range", () => {
    const outside = { ...input, workouts: [{ ...input.workouts[0], date: "2027-02-01" as const }] };
    expect(() => buildPlanDraft(outside, options)).toThrow(RangeError);
    const badType = { ...input, workouts: [{ ...input.workouts[0], type: "swim" as never }] };
    expect(() => buildPlanDraft(badType, options)).toThrow(RangeError);
    const blank = { ...input, workouts: [{ ...input.workouts[0], title: " " }] };
    expect(() => buildPlanDraft(blank, options)).toThrow(RangeError);
    const range = { ...input, plan: { ...input.plan, startDate: "2027-02-01" } };
    expect(() => buildPlanDraft(range, options)).toThrow(RangeError);
  });
});
