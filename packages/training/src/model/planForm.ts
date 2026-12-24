// The coach's plan form: the values as typed, the rules for them (FR-005, api.md A10), and the shape a save sends.
// Pure. The editor shows the messages next to the fields. The same rules run again on the server.
import { addDays, isDateKey, type DateKey } from "@milesstill/shared";
import type { PlanInput, PlannedWorkoutInput } from "../contracts";
import { MAX_WORKOUTS_PER_PLAN, type SavePlanInput } from "./plan";
import { planRangeFor } from "./planGrid";
import { weekStartOf } from "./week";
import { isHeartRateZone, isWorkoutType, type DateRange, type HeartRateZone, type PlanDraft, type PlannedWorkout, type WorkoutType } from "./records";

export const PLAN_LIMITS = {
  maxNameLength: 120,
  maxDescriptionLength: 1000,
  maxTitleLength: 120,
  maxNotesLength: 1000,
  /** 1,000 km, as for a logged run (api.md A10). */
  maxDistanceMetres: 1_000_000,
  /** About 278 hours, as for a logged run. */
  maxDurationSeconds: 1_000_000,
  maxWorkouts: MAX_WORKOUTS_PER_PLAN,
} as const;

/** One workout as the editor holds it. `key` is local to the editor; `id` is the stored workout id, when there is one. */
export type EditorWorkout = {
  key: string;
  id?: string;
  date: string;
  title: string;
  type: WorkoutType;
  distanceMetres: number | null;
  durationSeconds: number | null;
  zone: HeartRateZone | null;
  notes: string;
};

/** The whole plan form. Dates are text as typed (or chosen), so they may not be valid yet. */
export type PlanFormValues = {
  athleteId: string;
  name: string;
  description: string;
  startDate: string;
  endDate: string;
  workouts: EditorWorkout[];
};

export type PlanDetailErrors = {
  athleteId?: string;
  name?: string;
  description?: string;
  startDate?: string;
  endDate?: string;
  workouts?: string;
};

export type WorkoutErrors = {
  date?: string;
  title?: string;
  type?: string;
  distanceMetres?: string;
  durationSeconds?: string;
  zone?: string;
  notes?: string;
};

export type PlanFormErrors = {
  details: PlanDetailErrors;
  /** Keyed by the editor key of each workout. Only workouts with a message appear. */
  workouts: Record<string, WorkoutErrors>;
};

/**
 * A run needs a distance or a time, so the athlete knows what to do. Rest, cross training and strength do not: they can
 * be done for any length of time, or by feel, so their distance and time are optional.
 */
export function needsDistanceOrTime(type: EditorWorkout["type"]): boolean {
  return type !== "rest" && type !== "cross" && type !== "strength";
}

function hasWorkoutRequirement(workout: Pick<EditorWorkout, "type" | "distanceMetres" | "durationSeconds">): boolean {
  return !needsDistanceOrTime(workout.type) || workout.distanceMetres !== null || workout.durationSeconds !== null;
}

/** The rules for the plan's own fields. The workouts are checked with `validateWorkout`. */
export function validatePlanDetails(values: Pick<PlanFormValues, "athleteId" | "name" | "description" | "startDate" | "endDate" | "workouts">): PlanDetailErrors {
  const errors: PlanDetailErrors = {};
  if (!values.athleteId) errors.athleteId = "Choose the athlete this plan is for.";

  const name = values.name.trim();
  if (name.length === 0) errors.name = "Give the plan a name.";
  else if (name.length > PLAN_LIMITS.maxNameLength) errors.name = `Keep the name under ${PLAN_LIMITS.maxNameLength} characters.`;

  if (values.description.trim().length > PLAN_LIMITS.maxDescriptionLength) {
    errors.description = `Keep the description under ${PLAN_LIMITS.maxDescriptionLength.toLocaleString("en-GB")} characters.`;
  }

  if (!isDateKey(values.startDate)) errors.startDate = "Choose a start date.";
  if (!isDateKey(values.endDate)) errors.endDate = "Choose an end date.";
  if (isDateKey(values.startDate) && isDateKey(values.endDate)) {
    if (values.endDate < values.startDate) errors.endDate = "The end date must be on or after the start date.";
    else if (!planRangeFor(values.startDate, values.endDate)) errors.endDate = "A plan can run for 52 weeks at most.";
  }

  if (values.workouts.length > PLAN_LIMITS.maxWorkouts) {
    errors.workouts = `A plan can hold at most ${PLAN_LIMITS.maxWorkouts} workouts.`;
  }
  return errors;
}

/**
 * The rules for one workout. `range` is the plan's dates when they are valid, or null. Without a range only the
 * date's form is checked, because the plan's dates are the reference for "inside the plan".
 */
export function validateWorkout(workout: Omit<EditorWorkout, "key">, range: DateRange | null): WorkoutErrors {
  const errors: WorkoutErrors = {};

  if (!isDateKey(workout.date)) errors.date = "Choose a date.";
  else if (range && (workout.date < range.from || workout.date > range.to)) errors.date = "Choose a date inside the plan.";

  const title = workout.title.trim();
  if (title.length === 0) errors.title = "Give the workout a title.";
  else if (title.length > PLAN_LIMITS.maxTitleLength) errors.title = `Keep the title under ${PLAN_LIMITS.maxTitleLength} characters.`;

  if (!isWorkoutType(workout.type)) errors.type = "Choose a workout type.";

  if (workout.distanceMetres !== null) {
    if (!Number.isFinite(workout.distanceMetres) || workout.distanceMetres <= 0) errors.distanceMetres = "The distance must be more than zero.";
    else if (workout.distanceMetres > PLAN_LIMITS.maxDistanceMetres) errors.distanceMetres = "The distance is too large.";
  }
  if (workout.durationSeconds !== null) {
    if (!Number.isFinite(workout.durationSeconds) || workout.durationSeconds <= 0) errors.durationSeconds = "The time must be more than zero.";
    else if (workout.durationSeconds > PLAN_LIMITS.maxDurationSeconds) errors.durationSeconds = "The time is too long.";
  }
  if (!hasWorkoutRequirement(workout)) errors.distanceMetres = "Add a distance or a time, so the athlete knows what to do.";

  if (workout.zone !== null && !isHeartRateZone(workout.zone)) errors.zone = "Choose a zone from 1 to 5.";

  if (workout.notes.trim().length > PLAN_LIMITS.maxNotesLength) {
    errors.notes = `Keep the notes under ${PLAN_LIMITS.maxNotesLength.toLocaleString("en-GB")} characters.`;
  }
  return errors;
}

/** Every rule for the form, at once. */
export function validatePlanForm(values: PlanFormValues): PlanFormErrors {
  const range = planRangeFor(values.startDate, values.endDate);
  const workouts: Record<string, WorkoutErrors> = {};
  for (const workout of values.workouts) {
    const errors = validateWorkout(workout, range);
    if (Object.keys(errors).length > 0) workouts[workout.key] = errors;
  }
  return { details: validatePlanDetails(values), workouts };
}

/** True when any field or workout has a message. */
export function hasFormErrors(errors: PlanFormErrors): boolean {
  return Object.values(errors.details).some((message) => typeof message === "string") || Object.keys(errors.workouts).length > 0;
}

/**
 * The shape `savePlan` takes. Call it only when `validatePlanForm` finds no errors. Text is trimmed, empty optional
 * fields are left out (the database refuses `undefined`), and a workout keeps its id when it has one.
 */
export function toSavePlanInput(values: PlanFormValues, planId?: string): SavePlanInput {
  const plan: PlanInput = {
    name: values.name.trim(),
    startDate: values.startDate,
    endDate: values.endDate,
  };
  const description = values.description.trim();
  if (description) plan.description = description;

  const workouts: PlannedWorkoutInput[] = values.workouts.map((workout) => {
    const input: PlannedWorkoutInput = {
      date: workout.date,
      title: workout.title.trim(),
      type: workout.type,
    };
    if (workout.id) input.id = workout.id;
    if (workout.distanceMetres !== null) input.distanceMetres = workout.distanceMetres;
    if (workout.durationSeconds !== null) input.durationSeconds = workout.durationSeconds;
    if (workout.zone !== null) input.zone = workout.zone;
    const notes = workout.notes.trim();
    if (notes) input.notes = notes;
    return input;
  });

  const input: SavePlanInput = { athleteId: values.athleteId, plan, workouts };
  if (planId) input.planId = planId;
  return input;
}

/** A workout as the editor holds it, from a stored one. */
export function editorWorkoutFrom(workout: PlannedWorkout, key: string = workout.id): EditorWorkout {
  return {
    key,
    id: workout.id,
    date: workout.date,
    title: workout.title,
    type: workout.type,
    distanceMetres: workout.distanceMetres ?? null,
    durationSeconds: workout.durationSeconds ?? null,
    zone: workout.zone ?? null,
    notes: workout.notes ?? "",
  };
}

/** The workouts of a stored draft, by date, then title. */
export function editorWorkoutsOf(draft: PlanDraft): EditorWorkout[] {
  return Object.values(draft.workouts)
    .sort((a, b) => a.date.localeCompare(b.date) || a.title.localeCompare(b.title) || a.id.localeCompare(b.id))
    .map((workout) => editorWorkoutFrom(workout));
}

/** The values of a form for a stored draft. */
export function formValuesOf(draft: PlanDraft): PlanFormValues {
  return {
    athleteId: draft.plan.athleteId,
    name: draft.plan.name,
    description: draft.plan.description ?? "",
    startDate: draft.plan.startDate,
    endDate: draft.plan.endDate,
    workouts: editorWorkoutsOf(draft),
  };
}

/**
 * The values of a new plan: no workouts, the athlete is the first on the roster, and the dates are the six weeks
 * from the next Monday after `today`, so the form starts with a valid plan to fill in.
 */
export function newFormValues(athleteId: string, today: DateKey): PlanFormValues {
  const startDate = addDays(weekStartOf(today), 7);
  return { athleteId, name: "", description: "", startDate, endDate: addDays(startDate, 6 * 7 - 1), workouts: [] };
}
