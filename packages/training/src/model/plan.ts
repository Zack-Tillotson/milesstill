// The owner's plan, and what a save of it stores (FR-005). Pure.
import { isDateKey } from "@milesstill/shared";
import type { PlanInput, PlannedWorkoutInput } from "../contracts";
import { isValidPlanRange, isWorkoutType, type Plan, type PlannedWorkout } from "./records";

/** Limit from api.md A10: at most 500 workouts in one plan save. */
export const MAX_WORKOUTS_PER_PLAN = 500;

/** What a save sends: the plan's own fields and every workout in it. */
export type SavePlanInput = PlanInput & { workouts: PlannedWorkoutInput[] };

/**
 * The plan and its workouts as a save stores them. Every workout must fall inside the plan's dates and have a known type.
 * A workout keeps its id when it has one, and gets a new id otherwise.
 */
export function buildPlan(
  input: SavePlanInput,
  options: { athleteId: string; createdAt: number; now: number; newWorkoutId: () => string },
): { plan: Plan; workouts: Record<string, PlannedWorkout> } {
  // The app always sends the end. The server may leave it out once a race sets it (ADR-027), and this model holds no race.
  const endDate = input.endDate;
  if (endDate === undefined) throw new RangeError("The plan needs an end date.");
  if (!isValidPlanRange(input.startDate, endDate)) throw new RangeError("The plan must start on or before it ends.");
  if (input.workouts.length > MAX_WORKOUTS_PER_PLAN) throw new RangeError(`A plan can hold at most ${MAX_WORKOUTS_PER_PLAN} workouts.`);

  const plan: Plan = {
    startDate: input.startDate,
    endDate,
    createdAt: options.createdAt,
    updatedAt: options.now,
  };
  const description = input.description?.trim();
  if (description) plan.description = description;

  const workouts: Record<string, PlannedWorkout> = {};
  for (const workout of input.workouts) {
    if (!isDateKey(workout.date) || workout.date < input.startDate || workout.date > endDate) {
      throw new RangeError(`A workout is dated outside the plan: ${String(workout.date)}.`);
    }
    if (!isWorkoutType(workout.type)) throw new RangeError(`Unknown workout type: ${String(workout.type)}.`);
    if (workout.title.trim().length === 0) throw new RangeError("Each workout needs a title.");
    const id = workout.id ?? options.newWorkoutId();
    const stored: PlannedWorkout = {
      id,
      athleteId: options.athleteId,
      date: workout.date,
      title: workout.title.trim(),
      type: workout.type,
    };
    if (workout.distanceMetres !== undefined) stored.distanceMetres = workout.distanceMetres;
    if (workout.durationSeconds !== undefined) stored.durationSeconds = workout.durationSeconds;
    if (workout.zone !== undefined) stored.zone = workout.zone;
    const notes = workout.notes?.trim();
    if (notes) stored.notes = notes;
    workouts[id] = stored;
  }
  return { plan, workouts };
}
