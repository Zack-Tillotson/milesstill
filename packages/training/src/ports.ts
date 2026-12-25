// The data the training views need, as interfaces. `packages/firebase/src/training` implements them with the
// database and the callables; `memory/` implements them in memory for tests and Storybook.
//
// Every read of a person's data takes the athlete id (or the coach id) explicitly. The database rules decide
// access; these ports only say what to ask for.
import type { DateKey } from "@milesstill/shared";
import type { TrainingCallables } from "./contracts";
import type { CreateLogInput, LogPatch } from "./model/runLog";
import type { DayNotes } from "./model/notes";
import type { Plan, PlanDraft, PlannedWorkout, RunLog, StrengthSession } from "./model/records";
import type { StrengthCreateInput, StrengthPatch } from "./model/strengthLog";

/** Stops a live subscription. Safe to call more than once. */
export type Unsubscribe = () => void;

export type SaveDraftInput = TrainingCallables["savePlan"]["input"];
export type SaveDraftResult = TrainingCallables["savePlan"]["output"];
export type AssignResult = TrainingCallables["assignPlan"]["output"];
export type RemovePlanResult = TrainingCallables["removePlan"]["output"];
export type DeleteDraftResult = TrainingCallables["deleteDraft"]["output"];

/** Plans and planned workouts, as an athlete sees them. */
export interface PlanReadPort {
  /** Live. Calls `onData` with the workouts dated from `from` to `to` (both inclusive), in date order, now and on every change. */
  subscribeWorkouts(
    athleteId: string,
    from: DateKey,
    to: DateKey,
    onData: (workouts: PlannedWorkout[]) => void,
    onError?: (error: Error) => void,
  ): Unsubscribe;
  /** One workout by id, whatever its date. Null when there is none. */
  getWorkout(athleteId: string, workoutId: string): Promise<PlannedWorkout | null>;
  /** The plan the athlete is following today (api.md A2). Null when no plan is assigned. */
  getActivePlan(athleteId: string): Promise<Plan | null>;
  /** Every plan assigned to the athlete, newest first. */
  listPlans(athleteId: string): Promise<Plan[]>;
}

/** Run logs: manual logs and Garmin imports. */
export interface LogPort {
  /** Live. Calls `onData` with the logs dated from `from` to `to` (both inclusive), in date order, now and on every change. */
  subscribeLogs(
    athleteId: string,
    from: DateKey,
    to: DateKey,
    onData: (logs: RunLog[]) => void,
    onError?: (error: Error) => void,
  ): Unsubscribe;
  getLog(athleteId: string, date: DateKey, id: string): Promise<RunLog | null>;
  /** Creates a manual log under the signed-in athlete. Resolves with the stored log. */
  createLog(input: CreateLogInput): Promise<RunLog>;
  /** Edits a log. Keeps `original` on an import, so the import can be reset (FR-017). Resolves with the stored log. */
  updateLog(athleteId: string, date: DateKey, id: string, patch: LogPatch): Promise<RunLog>;
  deleteLog(athleteId: string, date: DateKey, id: string): Promise<void>;
}

/** Strength sessions (D-123, FR-025): manual sessions and Garmin imports, kept apart from runs. */
export interface StrengthPort {
  /** Live. Calls `onData` with the sessions dated from `from` to `to` (both inclusive), in date order, now and on every change. */
  subscribe(
    athleteId: string,
    from: DateKey,
    to: DateKey,
    onData: (sessions: StrengthSession[]) => void,
    onError?: (error: Error) => void,
  ): Unsubscribe;
  /** Creates a session the athlete logged by hand. Resolves with the stored session. */
  create(input: StrengthCreateInput): Promise<StrengthSession>;
  /** Edits a session the athlete logged by hand. Garmin sessions are not edited here. */
  update(athleteId: string, date: DateKey, id: string, patch: StrengthPatch): Promise<StrengthSession>;
  delete(athleteId: string, date: DateKey, id: string): Promise<void>;
}

/** The athlete's notes on each day's run: how it felt and a comment (D-111). Written by the athlete; read by their coach. */
export interface NotesPort {
  /** Live. Calls `onData` with the notes for each day from `from` to `to` (both inclusive), keyed by date. */
  subscribe(
    athleteId: string,
    from: DateKey,
    to: DateKey,
    onData: (notes: Map<DateKey, DayNotes>) => void,
    onError?: (error: Error) => void,
  ): Unsubscribe;
  /** Saves the notes for a day. Null removes them. Never touches the day's runs. */
  save(athleteId: string, date: DateKey, notes: DayNotes | null): Promise<void>;
}

/** A coach's plans: drafts they are writing, and plans assigned to athletes (FR-005). Used by the coach views. */
export interface PlanAuthoringPort {
  /** The coach's own drafts. Drafts never reach the athlete (api.md A1). */
  listDrafts(coachId: string): Promise<PlanDraft[]>;
  getDraft(coachId: string, planId: string): Promise<PlanDraft | null>;
  /** Saves a draft (the `savePlan` callable). */
  saveDraft(input: SaveDraftInput): Promise<SaveDraftResult>;
  /** Publishes a saved draft to an athlete (the `assignPlan` callable). */
  assign(planId: string, athleteId: string): Promise<AssignResult>;
  /** The plans assigned to one athlete. */
  listAssigned(athleteId: string): Promise<Plan[]>;
  /** Takes an assigned plan off the athlete: its workouts go, and matched runs keep their runs (the `removePlan` callable, D-126). */
  removeAssigned(athleteId: string, planId: string): Promise<RemovePlanResult>;
  /** Deletes a draft the coach wrote (the `deleteDraft` callable, D-126). The athlete never had it. */
  deleteDraft(planId: string): Promise<DeleteDraftResult>;
}

export type TrainingPorts = {
  plans: PlanReadPort;
  logs: LogPort;
  strength: StrengthPort;
  notes: NotesPort;
  authoring: PlanAuthoringPort;
};
