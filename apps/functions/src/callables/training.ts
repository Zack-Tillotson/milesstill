// Training callables (contract: packages/training/src/contracts.ts).
import { HEART_RATE_ZONES, WORKOUT_TYPES, isHeartRateZone, isValidPlanRange, type TrainingCallables } from "@milestill/training";
import { callableDefiner } from "../lib/callable";
import { invalidArgument } from "../lib/errors";
import * as v from "../lib/validate";
import { access } from "../policy";

const define = callableDefiner<TrainingCallables>();

const MAX_WORKOUTS_PER_PLAN = 500;
const MAX_METRE = 1_000_000;
const MAX_SECOND = 1_000_000;

function parseWorkout(data: unknown) {
  const input = v.requireObject(data, "workout");
  const zone = input.zone;
  if (zone !== undefined && zone !== null && !isHeartRateZone(zone)) {
    throw invalidArgument(`zone must be one of: ${HEART_RATE_ZONES.join(", ")}.`);
  }
  return {
    id: v.optionalId(input, "id"),
    date: v.requireDateKey(input, "date"),
    title: v.requireString(input, "title", { max: 120 }),
    type: v.requireEnum(input, "type", WORKOUT_TYPES),
    distanceMetres: v.optionalNumber(input, "distanceMetres", { min: 0, max: MAX_METRE }),
    durationSeconds: v.optionalNumber(input, "durationSeconds", { min: 0, max: MAX_SECOND }),
    zone: zone === undefined || zone === null ? undefined : (zone as (typeof HEART_RATE_ZONES)[number]),
    notes: v.optionalString(input, "notes", { max: 1000 }),
  };
}

export const savePlan = define("savePlan", {
  access: access.savePlan,
  parse: (data) => {
    const input = v.requireObject(data);
    const plan = v.requireObject(input.plan, "plan");
    const startDate = v.requireDateKey(plan, "startDate");
    const endDate = v.requireDateKey(plan, "endDate");
    if (!isValidPlanRange(startDate, endDate)) throw invalidArgument("endDate must not be before startDate.");
    return {
      athleteId: v.requireId(input, "athleteId"),
      planId: v.optionalId(input, "planId"),
      plan: {
        name: v.requireString(plan, "name", { max: 120 }),
        description: v.optionalString(plan, "description", { max: 2000 }),
        startDate,
        endDate,
      },
      workouts: v.requireArray(input, "workouts", { max: MAX_WORKOUTS_PER_PLAN }, parseWorkout),
    };
  },
});

export const assignPlan = define("assignPlan", {
  access: access.assignPlan,
  parse: (data) => {
    const input = v.requireObject(data);
    return { planId: v.requireId(input, "planId"), athleteId: v.requireId(input, "athleteId") };
  },
});
