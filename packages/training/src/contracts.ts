// Callable contracts for training (apps/functions implements them, packages/firebase calls them).
import type { DateKey } from "@milesstill/shared";
import type { PlannedWorkout, WorkoutType } from "./model/records";

/** The plan fields a coach edits. Templates are deferred (D-075), so a plan starts from scratch. */
export type PlanInput = {
  name: string;
  description?: string;
  startDate: DateKey;
  endDate: DateKey;
};

/** One workout in a plan being saved. `id` is set when editing an existing workout. */
export type PlannedWorkoutInput = {
  id?: string;
  date: DateKey;
  title: string;
  type: WorkoutType;
  distanceMetres?: number;
  durationSeconds?: number;
  zone?: PlannedWorkout["zone"];
  notes?: string;
};

export type TrainingCallables = {
  /** Coach. Writes the plan and its workouts as a draft, visible only to the coach. Does not reach the athlete. */
  savePlan: {
    input: { athleteId: string; planId?: string; plan: PlanInput; workouts: PlannedWorkoutInput[] };
    output: { planId: string; updatedAt: number; workoutCount: number };
  };
  /** Coach. Publishes a saved draft to the athlete: the plan and its workouts become the athlete's own. */
  assignPlan: {
    input: { planId: string; athleteId: string };
    output: { assignedAt: number; workoutCount: number };
  };
  /** Coach, active relationship. Removes an assigned plan from the athlete: the plan, its workouts, and the run matches to them (D-126). */
  removePlan: {
    input: { planId: string; athleteId: string };
    output: { removedAt: number; workoutCount: number; clearedRunCount: number };
  };
  /** Coach. Deletes a draft that was never assigned, or that the coach no longer needs (D-126). Does not touch the athlete. */
  deleteDraft: {
    input: { planId: string };
    output: { deletedAt: number };
  };
};

export const trainingCallableNames = ["savePlan", "assignPlan", "removePlan", "deleteDraft"] as const satisfies readonly (keyof TrainingCallables)[];
