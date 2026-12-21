// The plan editor's state, as a reducer (FR-005). Pure, so the save rules and the unsaved-changes check are tested
// without a view. The view runs the validation and the save; this file records what happened.
import type { EditorWorkout, PlanFormValues } from "./planForm";

export type SaveStatus = "idle" | "saving" | "saved" | "error";

export type PlanEditorState = {
  /** The plan's id once it has been saved (or when it was opened). Undefined for a plan never saved. */
  planId?: string;
  values: PlanFormValues;
  /** Gives each new workout a key the editor has not used. */
  nextKey: number;
  /** The snapshot of `values` at the last load or save. The form is dirty when the values differ from it. */
  baseline: string;
  /** The snapshot a save is sending. It becomes the baseline when the save succeeds. */
  pending?: string;
  saveStatus: SaveStatus;
  saveError?: string;
  /** The user has tried to save, so field errors show. Stays on after the first attempt. */
  submitted: boolean;
};

/** A workout as the workout dialog returns it. A key means "replace this workout"; none means "add one". */
export type WorkoutInput = Omit<EditorWorkout, "key"> & { key?: string };

export type PlanEditorAction =
  | { type: "field"; field: "athleteId" | "name" | "description" | "startDate" | "endDate"; value: string }
  | { type: "upsertWorkout"; workout: WorkoutInput }
  | { type: "removeWorkout"; key: string }
  | { type: "submitted" }
  | { type: "saveStarted" }
  | { type: "saveSucceeded"; planId: string }
  | { type: "saveFailed"; message: string };

/** A stable text form of the values, for the dirty check. Keys are included, so a removed workout counts. */
export function snapshotOf(values: PlanFormValues): string {
  return JSON.stringify(values);
}

export function initialPlanEditor(values: PlanFormValues, planId?: string): PlanEditorState {
  return {
    planId,
    values,
    nextKey: values.workouts.length + 1,
    baseline: snapshotOf(values),
    saveStatus: "idle",
    submitted: false,
  };
}

/** True when the values differ from the last load or save. */
export function isDirty(state: PlanEditorState): boolean {
  return snapshotOf(state.values) !== state.baseline;
}

export function planEditorReducer(state: PlanEditorState, action: PlanEditorAction): PlanEditorState {
  switch (action.type) {
    case "field":
      return { ...state, values: { ...state.values, [action.field]: action.value }, saveStatus: state.saveStatus === "saved" ? "idle" : state.saveStatus };

    case "upsertWorkout": {
      const { key, ...fields } = action.workout;
      const exists = key !== undefined && state.values.workouts.some((w) => w.key === key);
      if (exists) {
        return {
          ...state,
          values: { ...state.values, workouts: state.values.workouts.map((w) => (w.key === key ? { ...fields, key, id: w.id } : w)) },
        };
      }
      const newKey = `new-${state.nextKey}`;
      return {
        ...state,
        nextKey: state.nextKey + 1,
        values: { ...state.values, workouts: [...state.values.workouts, { ...fields, key: newKey }] },
      };
    }

    case "removeWorkout":
      return { ...state, values: { ...state.values, workouts: state.values.workouts.filter((w) => w.key !== action.key) } };

    case "submitted":
      return { ...state, submitted: true };

    case "saveStarted":
      return { ...state, submitted: true, saveStatus: "saving", pending: snapshotOf(state.values), saveError: undefined };

    case "saveSucceeded":
      return {
        ...state,
        planId: action.planId,
        baseline: state.pending ?? snapshotOf(state.values),
        pending: undefined,
        saveStatus: "saved",
        saveError: undefined,
      };

    case "saveFailed":
      return { ...state, pending: undefined, saveStatus: "error", saveError: action.message };
  }
}
