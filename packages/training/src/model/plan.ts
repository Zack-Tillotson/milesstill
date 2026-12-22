// Plans: which plan is active, and how a coach's draft is shaped when it is saved (FR-005). Pure.
import { isDateKey, type DateKey } from "@milesstill/shared";
import type { PlanInput, PlannedWorkoutInput } from "../contracts";
import { isValidPlanRange, isWorkoutType, type Plan, type PlanDraft, type PlannedWorkout } from "./records";

/** Limit from api.md A10: at most 500 workouts in one plan save. */
export const MAX_WORKOUTS_PER_PLAN = 500;

/**
 * The plan the athlete is following: the one whose dates cover today, the latest starting if several do.
 * When none covers today, the most recently updated assigned plan (api.md A2). Null when nothing is assigned.
 */
export function activePlanFor(plans: readonly Plan[], today: DateKey): Plan | null {
  const covering = plans
    .filter((plan) => plan.startDate <= today && today <= plan.endDate)
    .sort((a, b) => b.startDate.localeCompare(a.startDate));
  if (covering.length > 0) return covering[0];
  const latest = [...plans].sort((a, b) => b.updatedAt - a.updatedAt);
  return latest[0] ?? null;
}

export type SavePlanInput = { athleteId: string; planId?: string; plan: PlanInput; workouts: PlannedWorkoutInput[] };

/**
 * A draft from a save. Every workout must fall inside the plan's dates and have a known type. A workout keeps
 * its id when it has one, and gets a new id otherwise.
 */
export function buildPlanDraft(
  input: SavePlanInput,
  options: { coachId: string; planId: string; createdAt: number; now: number; newWorkoutId: () => string },
): PlanDraft {
  const { plan: planInput } = input;
  if (!isValidPlanRange(planInput.startDate, planInput.endDate)) throw new RangeError("The plan must start on or before it ends.");
  if (planInput.name.trim().length === 0) throw new RangeError("The plan needs a name.");
  if (input.workouts.length > MAX_WORKOUTS_PER_PLAN) throw new RangeError(`A plan can hold at most ${MAX_WORKOUTS_PER_PLAN} workouts.`);

  const plan: Plan = {
    id: options.planId,
    athleteId: input.athleteId,
    coachId: options.coachId,
    name: planInput.name.trim(),
    startDate: planInput.startDate,
    endDate: planInput.endDate,
    createdAt: options.createdAt,
    updatedAt: options.now,
  };
  const description = planInput.description?.trim();
  if (description) plan.description = description;

  const workouts: Record<string, PlannedWorkout> = {};
  for (const workout of input.workouts) {
    if (!isDateKey(workout.date) || workout.date < planInput.startDate || workout.date > planInput.endDate) {
      throw new RangeError(`A workout is dated outside the plan: ${String(workout.date)}.`);
    }
    if (!isWorkoutType(workout.type)) throw new RangeError(`Unknown workout type: ${String(workout.type)}.`);
    if (workout.title.trim().length === 0) throw new RangeError("Each workout needs a title.");
    const id = workout.id ?? options.newWorkoutId();
    const stored: PlannedWorkout = {
      id,
      planId: options.planId,
      athleteId: input.athleteId,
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
