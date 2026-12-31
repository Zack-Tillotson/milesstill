// The training ports over the database and the training callables. Every rule that decides what a stored record
// means is in @milesstill/training (model/); this file only reads, writes and calls.
import {
  editRunLog,
  editStrengthSession,
  newRunLog,
  newStrengthSession,
  type CreateLogInput,
  type LogPatch,
  type SavePlanInput,
  type SavePlanResult,
  type StrengthCreateInput,
  type StrengthPatch,
  type TrainingPorts,
  type Unsubscribe,
} from "@milesstill/training";
import {
  logPath,
  logsDayPath,
  logsPath,
  planPath,
  reflectionPath,
  reflectionsPath,
  strengthSessionPath,
  strengthSessionsDayPath,
  strengthSessionsPath,
  workoutsPath,
} from "../paths";
import type { TrainingStore } from "./store";
import { notesRecord, toLog, toLogs, toNotes, toPlan, toStrengthSession, toStrengthSessions, toWorkouts } from "./mapping";

/** What the adapter needs: the store, the savePlan callable, and the clock (injected so tests can fix it). */
export type TrainingBackend = {
  store: TrainingStore;
  savePlan: (input: SavePlanInput) => Promise<SavePlanResult>;
  /** Epoch milliseconds, for createdAt and updatedAt. */
  now?: () => number;
};

const noop = () => undefined;

export function buildTrainingPorts(backend: TrainingBackend): TrainingPorts {
  const { store } = backend;
  const now = backend.now ?? (() => Date.now());

  return {
    plans: {
      subscribeWorkouts(athleteId, from, to, onData, onError = noop): Unsubscribe {
        return store.subscribeRange(workoutsPath(athleteId), from, to, (value) => onData(toWorkouts(value, athleteId)), onError);
      },
      async getWorkout(athleteId, workoutId) {
        const workouts = toWorkouts(await store.read(workoutsPath(athleteId)), athleteId);
        return workouts.find((workout) => workout.id === workoutId) ?? null;
      },
      async getPlan(athleteId) {
        return toPlan(await store.read(planPath(athleteId)));
      },
    },

    planEdit: {
      save(input) {
        return backend.savePlan(input);
      },
    },

    logs: {
      subscribeLogs(athleteId, from, to, onData, onError = noop): Unsubscribe {
        return store.subscribeRange(logsPath(athleteId), from, to, (value) => onData(toLogs(value, athleteId)), onError);
      },
      async getLog(athleteId, date, id) {
        return toLog(await store.read(logPath(athleteId, date, id)), { athleteId, date, id });
      },
      async createLog(input: CreateLogInput) {
        const id = store.newKey(logsDayPath(input.athleteId, input.date));
        const log = newRunLog(input, id, now());
        await store.write(logPath(input.athleteId, input.date, id), log);
        return log;
      },
      async updateLog(athleteId, date, id, patch: LogPatch) {
        const path = logPath(athleteId, date, id);
        const current = toLog(await store.read(path), { athleteId, date, id });
        if (!current) throw new Error("That run was not found.");
        // editRunLog keeps `original`, so an import can always be reset (FR-017).
        const next = editRunLog(current, patch, now());
        await store.write(path, next);
        return next;
      },
      async deleteLog(athleteId, date, id) {
        await store.write(logPath(athleteId, date, id), null);
      },
    },

    // Strength sessions (D-123): the athlete writes manual ones straight to the database, under the rules. Garmin ones
    // are written by the import function.
    strength: {
      subscribe(athleteId, from, to, onData, onError = noop): Unsubscribe {
        return store.subscribeRange(strengthSessionsPath(athleteId), from, to, (value) => onData(toStrengthSessions(value, athleteId)), onError);
      },
      async create(input: StrengthCreateInput) {
        const id = store.newKey(strengthSessionsDayPath(input.athleteId, input.date));
        const session = newStrengthSession(input, id, now());
        await store.write(strengthSessionPath(input.athleteId, input.date, id), session);
        return session;
      },
      async update(athleteId, date, id, patch: StrengthPatch) {
        const path = strengthSessionPath(athleteId, date, id);
        const current = toStrengthSession(await store.read(path), { athleteId, date, id });
        if (!current) throw new Error("That session was not found.");
        const next = editStrengthSession(current, patch, now());
        // A changed date moves the record to the new day, and removes it from the old one.
        if (next.date !== date) {
          await store.write(strengthSessionPath(athleteId, next.date, id), next);
          await store.write(path, null);
        } else {
          await store.write(path, next);
        }
        return next;
      },
      async delete(athleteId, date, id) {
        await store.write(strengthSessionPath(athleteId, date, id), null);
      },
    },

    // The diary's entries live at reflections/{athleteId}/{date}: the path is kept from the check-in notes, so no data moves.
    diary: {
      subscribe(athleteId, from, to, onData, onError = noop): Unsubscribe {
        return store.subscribeRange(reflectionsPath(athleteId), from, to, (value) => onData(toNotes(value)), onError);
      },
      async save(athleteId, date, entry) {
        const record = entry ? notesRecord(entry, now()) : null;
        await store.write(reflectionPath(athleteId, date), record);
      },
    },
  };
}
