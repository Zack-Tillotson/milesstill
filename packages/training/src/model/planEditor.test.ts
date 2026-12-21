import { describe, expect, it } from "vitest";
import type { PlanFormValues, EditorWorkout } from "./planForm";
import { initialPlanEditor, isDirty, planEditorReducer, type PlanEditorState, type WorkoutInput } from "./planEditor";

const base: PlanFormValues = {
  athleteId: "athlete-jo",
  name: "Autumn 10 K",
  description: "",
  startDate: "2027-03-01",
  endDate: "2027-04-11",
  workouts: [
    { key: "w1", id: "w1", date: "2027-03-02", title: "Easy", type: "easy", distanceMetres: 5000, durationSeconds: 1800, zone: 2, notes: "" },
  ],
};

function start(values: PlanFormValues = base, planId?: string): PlanEditorState {
  return initialPlanEditor(values, planId);
}

function input(overrides: Partial<WorkoutInput> = {}): WorkoutInput {
  return { date: "2027-03-03", title: "Tempo", type: "tempo", distanceMetres: 8000, durationSeconds: null, zone: 3, notes: "", ...overrides };
}

describe("planEditorReducer: fields", () => {
  it("changes a field and makes the form dirty", () => {
    const state = planEditorReducer(start(), { type: "field", field: "name", value: "Spring 10 K" });
    expect(state.values.name).toBe("Spring 10 K");
    expect(isDirty(state)).toBe(true);
  });

  it("is clean again when a change is undone by hand", () => {
    const edited = planEditorReducer(start(), { type: "field", field: "name", value: "X" });
    expect(isDirty(planEditorReducer(edited, { type: "field", field: "name", value: "Autumn 10 K" }))).toBe(false);
  });

  it("a freshly opened form is not dirty", () => {
    expect(isDirty(start())).toBe(false);
  });
});

describe("planEditorReducer: workouts", () => {
  it("adds a workout with a new key", () => {
    const state = planEditorReducer(start(), { type: "upsertWorkout", workout: input() });
    expect(state.values.workouts).toHaveLength(2);
    expect(state.values.workouts[1]).toMatchObject({ key: "new-2", date: "2027-03-03", title: "Tempo" });
    expect(state.values.workouts[1].id).toBeUndefined();
    expect(isDirty(state)).toBe(true);
  });

  it("gives each added workout its own key", () => {
    let state = start({ ...base, workouts: [] });
    state = planEditorReducer(state, { type: "upsertWorkout", workout: input({ title: "A" }) });
    state = planEditorReducer(state, { type: "upsertWorkout", workout: input({ title: "B" }) });
    expect(state.values.workouts.map((w) => w.key)).toEqual(["new-1", "new-2"]);
  });

  it("replaces an existing workout and keeps its stored id", () => {
    const state = planEditorReducer(start(), { type: "upsertWorkout", workout: input({ key: "w1", title: "Changed" }) });
    expect(state.values.workouts).toHaveLength(1);
    expect(state.values.workouts[0]).toMatchObject({ key: "w1", id: "w1", title: "Changed" });
  });

  it("removes a workout", () => {
    const state = planEditorReducer(start(), { type: "removeWorkout", key: "w1" });
    expect(state.values.workouts).toEqual([]);
    expect(isDirty(state)).toBe(true);
  });

  it("keeps the next key counting past the stored workouts", () => {
    const many: PlanFormValues = {
      ...base,
      workouts: Array.from({ length: 3 }, (_, i) => ({ ...base.workouts[0], key: `w${i}`, id: `w${i}` }) as EditorWorkout),
    };
    const state = planEditorReducer(start(many), { type: "upsertWorkout", workout: input() });
    expect(state.values.workouts[3].key).toBe("new-4");
  });
});

describe("planEditorReducer: saving", () => {
  it("marks the submit, then the save, then clears the dirty check on success", () => {
    let state = planEditorReducer(start(), { type: "field", field: "name", value: "Renamed" });
    state = planEditorReducer(state, { type: "submitted" });
    expect(state.submitted).toBe(true);

    state = planEditorReducer(state, { type: "saveStarted" });
    expect(state.saveStatus).toBe("saving");
    state = planEditorReducer(state, { type: "saveSucceeded", planId: "plan-9" });
    expect(state).toMatchObject({ saveStatus: "saved", planId: "plan-9" });
    expect(isDirty(state)).toBe(false);
  });

  it("keeps the form dirty when the user edits while a save is running", () => {
    let state = planEditorReducer(start(), { type: "field", field: "name", value: "First" });
    state = planEditorReducer(state, { type: "saveStarted" });
    state = planEditorReducer(state, { type: "field", field: "name", value: "Second" });
    state = planEditorReducer(state, { type: "saveSucceeded", planId: "plan-1" });
    expect(state.values.name).toBe("Second");
    expect(isDirty(state)).toBe(true);
  });

  it("keeps the values and shows the error when a save fails, so the user can retry", () => {
    let state = planEditorReducer(start(), { type: "field", field: "name", value: "Renamed" });
    state = planEditorReducer(state, { type: "saveStarted" });
    state = planEditorReducer(state, { type: "saveFailed", message: "Not saved." });
    expect(state).toMatchObject({ saveStatus: "error", saveError: "Not saved." });
    expect(state.values.name).toBe("Renamed");
    expect(isDirty(state)).toBe(true);
  });

  it("goes back to idle when the user edits after a save", () => {
    let state = planEditorReducer(start(), { type: "saveStarted" });
    state = planEditorReducer(state, { type: "saveSucceeded", planId: "p" });
    expect(planEditorReducer(state, { type: "field", field: "name", value: "x" }).saveStatus).toBe("idle");
  });

  it("opens with the id of a stored plan", () => {
    expect(start(base, "plan-3").planId).toBe("plan-3");
    expect(start().planId).toBeUndefined();
  });
});
