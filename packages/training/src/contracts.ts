// Callable contracts for training (apps/functions implements them, packages/firebase calls them).
import type { DateKey } from "@milesstill/shared";
import type { PlannedWorkout, WorkoutType } from "./model/records";

/** The plan's own fields. The owner sets the end until the race sets it (ADR-027), so `endDate` is needed only before a race is saved. */
export type PlanInput = {
  startDate: DateKey;
  endDate?: DateKey;
  description?: string;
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
  /**
   * Owner. Writes the plan, and makes the owner's workouts exactly the ones given. A run matched to a workout that is
   * removed keeps the run and loses the match (D-126). `clearedRunCount` says how many runs lost theirs.
   */
  savePlan: {
    input: PlanInput & { workouts: PlannedWorkoutInput[] };
    output: { savedAt: number; workoutCount: number; clearedRunCount: number };
  };
};

export const trainingCallableNames = ["savePlan"] as const satisfies readonly (keyof TrainingCallables)[];
