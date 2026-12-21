import { describe, expect, it } from "vitest";
import type { PlanDraft, PlannedWorkout } from "./records";
import {
  PLAN_LIMITS,
  editorWorkoutsOf,
  formValuesOf,
  hasFormErrors,
  newFormValues,
  toSavePlanInput,
  validatePlanDetails,
  validatePlanForm,
  validateWorkout,
  type EditorWorkout,
  type PlanFormValues,
} from "./planForm";

function workout(overrides: Partial<EditorWorkout> = {}): EditorWorkout {
  return {
    key: "k1",
    date: "2027-03-02",
    title: "Easy run",
    type: "easy",
    distanceMetres: 8000,
    durationSeconds: 2700,
    zone: 2,
    notes: "",
    ...overrides,
  };
}

function values(overrides: Partial<PlanFormValues> = {}): PlanFormValues {
  return {
    athleteId: "athlete-jo",
    name: "Autumn 10 K",
    description: "",
    startDate: "2027-03-01",
    endDate: "2027-04-11",
    workouts: [workout()],
    ...overrides,
  };
}

describe("validatePlanDetails", () => {
  it("accepts a complete plan", () => {
    expect(validatePlanDetails(values())).toEqual({});
  });

  it("needs an athlete, a name and both dates", () => {
    const errors = validatePlanDetails(values({ athleteId: "", name: "  ", startDate: "", endDate: "" }));
    expect(errors.athleteId).toBeDefined();
    expect(errors.name).toBe("Give the plan a name.");
    expect(errors.startDate).toBe("Choose a start date.");
    expect(errors.endDate).toBe("Choose an end date.");
  });

  it("refuses an end before the start", () => {
    expect(validatePlanDetails(values({ startDate: "2027-03-10", endDate: "2027-03-01" })).endDate).toBe(
      "The end date must be on or after the start date.",
    );
  });

  it("refuses a plan longer than 52 weeks, and accepts exactly 52", () => {
    expect(validatePlanDetails(values({ startDate: "2027-01-04", endDate: "2028-01-02" })).endDate).toBeUndefined();
    expect(validatePlanDetails(values({ startDate: "2027-01-04", endDate: "2028-01-03" })).endDate).toBe("A plan can run for 52 weeks at most.");
  });

  it("keeps the name and the description within their limits", () => {
    expect(validatePlanDetails(values({ name: "x".repeat(PLAN_LIMITS.maxNameLength + 1) })).name).toMatch(/under 120/);
    expect(validatePlanDetails(values({ description: "x".repeat(PLAN_LIMITS.maxDescriptionLength + 1) })).description).toMatch(/under 1,000/);
  });

  it("refuses more than 500 workouts", () => {
    const many = Array.from({ length: 501 }, (_, i) => workout({ key: `k${i}` }));
    expect(validatePlanDetails(values({ workouts: many })).workouts).toMatch(/at most 500/);
  });
});

describe("validateWorkout", () => {
  const range = { from: "2027-03-01", to: "2027-04-11" };

  it("accepts a workout inside the plan", () => {
    expect(validateWorkout(workout(), range)).toEqual({});
  });

  it("refuses a date outside the plan, and checks the date's form alone without a range", () => {
    expect(validateWorkout(workout({ date: "2027-05-01" }), range).date).toBe("Choose a date inside the plan.");
    expect(validateWorkout(workout({ date: "2027-05-01" }), null).date).toBeUndefined();
    expect(validateWorkout(workout({ date: "2027-02-31" }), null).date).toBe("Choose a date.");
  });

  it("needs a title of at most 120 characters", () => {
    expect(validateWorkout(workout({ title: "  " }), range).title).toBe("Give the workout a title.");
    expect(validateWorkout(workout({ title: "x".repeat(121) }), range).title).toMatch(/under 120/);
  });

  it("needs a known type", () => {
    expect(validateWorkout(workout({ type: "swim" as EditorWorkout["type"] }), range).type).toBe("Choose a workout type.");
  });

  it("needs a distance or a time, except for a rest day", () => {
    const none = { distanceMetres: null, durationSeconds: null };
    expect(validateWorkout(workout(none), range).distanceMetres).toMatch(/Add a distance or a time/);
    expect(validateWorkout(workout({ ...none, durationSeconds: 1800 }), range).distanceMetres).toBeUndefined();
    expect(validateWorkout(workout({ ...none, type: "rest" }), range)).toEqual({});
  });

  it("does not need a distance or a time for cross training", () => {
    const none = { distanceMetres: null, durationSeconds: null };
    expect(validateWorkout(workout({ ...none, type: "cross", title: "Bike" }), range)).toEqual({});
    expect(validateWorkout(workout({ ...none, type: "cross", title: "Bike", durationSeconds: 1800 }), range)).toEqual({});
  });

  it("keeps distance and time above zero and within limits", () => {
    expect(validateWorkout(workout({ distanceMetres: 0 }), range).distanceMetres).toBe("The distance must be more than zero.");
    expect(validateWorkout(workout({ distanceMetres: PLAN_LIMITS.maxDistanceMetres + 1 }), range).distanceMetres).toBe("The distance is too large.");
    expect(validateWorkout(workout({ durationSeconds: -5 }), range).durationSeconds).toBe("The time must be more than zero.");
    expect(validateWorkout(workout({ durationSeconds: PLAN_LIMITS.maxDurationSeconds + 1 }), range).durationSeconds).toBe("The time is too long.");
  });

  it("checks the zone and the notes length", () => {
    expect(validateWorkout(workout({ zone: 6 as unknown as EditorWorkout["zone"] }), range).zone).toBe("Choose a zone from 1 to 5.");
    expect(validateWorkout(workout({ zone: null }), range).zone).toBeUndefined();
    expect(validateWorkout(workout({ notes: "x".repeat(PLAN_LIMITS.maxNotesLength + 1) }), range).notes).toMatch(/under 1,000/);
  });
});

describe("validatePlanForm", () => {
  it("reports the workouts with errors by key", () => {
    const errors = validatePlanForm(values({ workouts: [workout(), workout({ key: "bad", date: "2027-09-01" })] }));
    expect(Object.keys(errors.workouts)).toEqual(["bad"]);
    expect(hasFormErrors(errors)).toBe(true);
  });

  it("finds no errors in a valid form", () => {
    expect(hasFormErrors(validatePlanForm(values()))).toBe(false);
  });

  it("checks workouts against the range only when the plan's dates are valid", () => {
    const errors = validatePlanForm(values({ startDate: "2027-13-01", workouts: [workout({ date: "2027-09-01" })] }));
    expect(errors.workouts).toEqual({});
    expect(errors.details.startDate).toBe("Choose a start date.");
  });
});

describe("toSavePlanInput", () => {
  it("trims text, keeps the workout ids, and leaves out empty optional fields", () => {
    const input = toSavePlanInput(
      values({
        name: "  Autumn 10 K  ",
        description: "   ",
        workouts: [workout({ id: "w-stored", title: " Easy ", notes: " Steady. " }), workout({ key: "new-1", id: undefined, notes: "", distanceMetres: null, zone: null })],
      }),
      "plan-1",
    );
    expect(input).toEqual({
      athleteId: "athlete-jo",
      planId: "plan-1",
      plan: { name: "Autumn 10 K", startDate: "2027-03-01", endDate: "2027-04-11" },
      workouts: [
        { id: "w-stored", date: "2027-03-02", title: "Easy", type: "easy", distanceMetres: 8000, durationSeconds: 2700, zone: 2, notes: "Steady." },
        { date: "2027-03-02", title: "Easy run", type: "easy", durationSeconds: 2700 },
      ],
    });
  });

  it("has no undefined values and no planId for a new plan", () => {
    const input = toSavePlanInput(values({ workouts: [] }));
    expect(input).not.toHaveProperty("planId");
    expect(JSON.stringify(input)).not.toContain("undefined");
    expect(input.plan).not.toHaveProperty("description");
  });
});

describe("editing a stored draft", () => {
  const draft: PlanDraft = {
    plan: {
      id: "plan-1",
      athleteId: "athlete-jo",
      coachId: "coach-sam",
      name: "Autumn 10 K",
      description: "Six weeks.",
      startDate: "2027-03-01",
      endDate: "2027-04-11",
      createdAt: 1,
      updatedAt: 1,
    },
    workouts: {
      b: { id: "b", planId: "plan-1", athleteId: "athlete-jo", date: "2027-03-05", title: "Later", type: "tempo" },
      a: { id: "a", planId: "plan-1", athleteId: "athlete-jo", date: "2027-03-02", title: "Earlier", type: "easy", zone: 2 } as PlannedWorkout,
    },
  };

  it("orders a draft's workouts by date", () => {
    expect(editorWorkoutsOf(draft).map((w) => w.id)).toEqual(["a", "b"]);
  });

  it("builds the form values from a draft, with empty optional fields as null or empty", () => {
    const form = formValuesOf(draft);
    expect(form.description).toBe("Six weeks.");
    expect(form.workouts[1]).toEqual({
      key: "b",
      id: "b",
      date: "2027-03-05",
      title: "Later",
      type: "tempo",
      distanceMetres: null,
      durationSeconds: null,
      zone: null,
      notes: "",
    });
  });
});

describe("newFormValues", () => {
  it("starts six weeks from the Monday after today, with the first athlete", () => {
    // Wednesday 2027-03-03: the next Monday is 8 March. Six weeks run to Sunday 18 April.
    const form = newFormValues("athlete-jo", "2027-03-03");
    expect(form).toEqual({ athleteId: "athlete-jo", name: "", description: "", startDate: "2027-03-08", endDate: "2027-04-18", workouts: [] });
    expect(validatePlanDetails({ ...form, name: "New" })).toEqual({});
  });
});
