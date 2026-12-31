// The data the training views need, as interfaces. `packages/firebase/src/training` implements them with the
// database and the callables; `memory/` implements them in memory for tests and Storybook.
//
// Every read of a person's data takes the athlete id explicitly. The database rules decide access; these ports only
// say what to ask for.
import type { DateKey } from "@milesstill/shared";
import type { TrainingCallables } from "./contracts";
import type { CreateLogInput, LogPatch } from "./model/runLog";
import type { DayNotes } from "./model/notes";
import type { SavePlanInput } from "./model/plan";
import type { Plan, PlannedWorkout, RunLog, StrengthSession } from "./model/records";
import type { StrengthCreateInput, StrengthPatch } from "./model/strengthLog";

/** Stops a live subscription. Safe to call more than once. */
export type Unsubscribe = () => void;

export type SavePlanResult = TrainingCallables["savePlan"]["output"];

/** The plan and its planned workouts, as the owner sees them. */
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
  /** The owner's plan. Null until one is saved. */
  getPlan(athleteId: string): Promise<Plan | null>;
}

/** Saves the owner's plan in place, and its workouts with it. */
export interface PlanEditPort {
  /** Writes the plan and makes the owner's workouts the ones given (the `savePlan` callable, D-126). */
  save(input: SavePlanInput): Promise<SavePlanResult>;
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

/** The training diary: one entry a day, with how it felt, what was written and photos (D-111, FR-020). */
export interface DiaryPort {
  /** Live. Calls `onData` with the entries for each day from `from` to `to` (both inclusive), keyed by date. */
  subscribe(
    athleteId: string,
    from: DateKey,
    to: DateKey,
    onData: (entries: Map<DateKey, DayNotes>) => void,
    onError?: (error: Error) => void,
  ): Unsubscribe;
  /** Saves the entry for a day. Null removes it. Never touches the day's runs. */
  save(athleteId: string, date: DateKey, entry: DayNotes | null): Promise<void>;
}

export type TrainingPorts = {
  plans: PlanReadPort;
  planEdit: PlanEditPort;
  logs: LogPort;
  strength: StrengthPort;
  diary: DiaryPort;
};
