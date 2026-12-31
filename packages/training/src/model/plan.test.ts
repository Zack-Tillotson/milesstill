import { describe, expect, it } from "vitest";
import { buildPlan } from "./plan";

describe("buildPlan", () => {
  const input = {
    startDate: "2027-01-04" as const,
    endDate: "2027-01-17" as const,
    description: "  Spring  ",
    workouts: [
      { id: "keep", date: "2027-01-05" as const, title: "Easy", type: "easy" as const, distanceMetres: 8000 },
      { date: "2027-01-06" as const, title: "Long", type: "long" as const, distanceMetres: 16000, notes: " Steady. " },
    ],
  };
  const options = { athleteId: "a", createdAt: 10, now: 20, newWorkoutId: () => "new-1" };

  it("builds the plan, and its workouts keyed by id, with the athlete set on each", () => {
    const built = buildPlan(input, options);
    expect(built.plan).toEqual({
      startDate: "2027-01-04",
      endDate: "2027-01-17",
      description: "Spring",
      createdAt: 10,
      updatedAt: 20,
    });
    expect(Object.keys(built.workouts).sort()).toEqual(["keep", "new-1"]);
    expect(built.workouts["new-1"]).toEqual({
      id: "new-1",
      athleteId: "a",
      date: "2027-01-06",
      title: "Long",
      type: "long",
      distanceMetres: 16000,
      notes: "Steady.",
    });
  });

  it("leaves out a blank description", () => {
    const built = buildPlan({ ...input, description: " " }, options);
    expect(built.plan).not.toHaveProperty("description");
  });

  it("refuses a workout outside the plan, an unknown type, a blank title, or a bad range", () => {
    const outside = { ...input, workouts: [{ ...input.workouts[0], date: "2027-02-01" as const }] };
    expect(() => buildPlan(outside, options)).toThrow(RangeError);
    const badType = { ...input, workouts: [{ ...input.workouts[0], type: "swim" as never }] };
    expect(() => buildPlan(badType, options)).toThrow(RangeError);
    const blank = { ...input, workouts: [{ ...input.workouts[0], title: " " }] };
    expect(() => buildPlan(blank, options)).toThrow(RangeError);
    const range = { ...input, startDate: "2027-02-01" as const };
    expect(() => buildPlan(range, options)).toThrow(RangeError);
  });
});
