// In-memory training ports for tests, Storybook and the demo mode. Same rules as the database adapter,
// because both call the pure functions in model/. Calls resolve on the next tick, like a network call would.
import type { TrainingPorts, Unsubscribe } from "../ports";
import { buildPlan } from "../model/plan";
import type { DayNotes } from "../model/notes";
import { editRunLog, newRunLog, type CreateLogInput, type LogPatch } from "../model/runLog";
import { editStrengthSession, newStrengthSession, type StrengthCreateInput, type StrengthPatch } from "../model/strengthLog";
import { inRange } from "../model/week";
import type { Plan, PlannedWorkout, RunLog, StrengthSession } from "../model/records";

/** Starting data. Every list is optional. Missing lists are empty. */
export type TrainingSeed = {
  /** The owner's uid. The plan and the owner's workouts are the owner's, and `save` replaces them. Defaults to "owner". */
  owner?: string;
  /** The owner's plan. Null or missing until one is saved. */
  plan?: Plan | null;
  workouts?: PlannedWorkout[];
  logs?: RunLog[];
  /** Strength sessions (D-123). */
  strength?: StrengthSession[];
  /** The athlete's notes, keyed by athlete and date. */
  notes?: { athleteId: string; date: string; notes: DayNotes }[];
};

type Listener = () => void;

export function createMemoryTrainingPorts(seed: TrainingSeed = {}): TrainingPorts {
  const owner = seed.owner ?? "owner";
  let plan: Plan | null = seed.plan ?? null;
  let workouts: PlannedWorkout[] = [...(seed.workouts ?? [])];
  let logs: RunLog[] = [...(seed.logs ?? [])];
  let strength: StrengthSession[] = [...(seed.strength ?? [])];
  let notes: { athleteId: string; date: string; notes: DayNotes }[] = [...(seed.notes ?? [])];
  const listeners = new Set<Listener>();
  let counter = 0;

  const nextId = (prefix: string) => `${prefix}-${Date.now().toString(36)}-${++counter}`;
  const changed = () => listeners.forEach((listener) => listener());

  /** A live subscription: sends the current value on the next tick, then again after each change. */
  function subscribe<T>(read: () => T, onData: (value: T) => void): Unsubscribe {
    let active = true;
    const send = () => {
      if (active) onData(read());
    };
    const listener: Listener = send;
    listeners.add(listener);
    queueMicrotask(send);
    return () => {
      active = false;
      listeners.delete(listener);
    };
  }

  const sortedWorkouts = (list: PlannedWorkout[]) => [...list].sort((a, b) => a.date.localeCompare(b.date) || a.id.localeCompare(b.id));
  const sortedLogs = (list: RunLog[]) => [...list].sort((a, b) => a.date.localeCompare(b.date) || a.id.localeCompare(b.id));

  const planPort: TrainingPorts["plans"] = {
    subscribeWorkouts(athleteId, from, to, onData) {
      return subscribe(
        () => sortedWorkouts(workouts.filter((w) => w.athleteId === athleteId && inRange(w.date, { from, to }))),
        onData,
      );
    },
    async getWorkout(athleteId, workoutId) {
      return workouts.find((w) => w.athleteId === athleteId && w.id === workoutId) ?? null;
    },
    async getPlan(athleteId) {
      return athleteId === owner ? plan : null;
    },
  };

  const planEdit: TrainingPorts["planEdit"] = {
    async save(input) {
      const now = Date.now();
      const built = buildPlan(input, {
        athleteId: owner,
        createdAt: plan?.createdAt ?? now,
        now,
        newWorkoutId: () => nextId("workout"),
      });
      // A run matched to a workout that is removed keeps the run and loses the match (D-126).
      const kept = new Set(Object.keys(built.workouts));
      const removedIds = new Set(workouts.filter((w) => w.athleteId === owner && !kept.has(w.id)).map((w) => w.id));
      let clearedRunCount = 0;
      logs = logs.map((log) => {
        if (log.athleteId !== owner || !log.plannedWorkoutId || !removedIds.has(log.plannedWorkoutId)) return log;
        clearedRunCount += 1;
        const { plannedWorkoutId: _id, matchedBy: _by, ...rest } = log;
        return rest;
      });
      const written = Object.values(built.workouts);
      workouts = [...workouts.filter((w) => w.athleteId !== owner), ...written];
      plan = built.plan;
      changed();
      return { savedAt: now, workoutCount: written.length, clearedRunCount };
    },
  };

  const notesPort: TrainingPorts["notes"] = {
    subscribe(athleteId, from, to, onData) {
      return subscribe(() => {
        const byDate = new Map<string, DayNotes>();
        for (const entry of notes) {
          if (entry.athleteId === athleteId && inRange(entry.date, { from, to })) byDate.set(entry.date, entry.notes);
        }
        return byDate;
      }, onData);
    },
    async save(athleteId, date, value) {
      notes = notes.filter((entry) => !(entry.athleteId === athleteId && entry.date === date));
      if (value) notes.push({ athleteId, date, notes: value });
      changed();
    },
  };

  const logPort: TrainingPorts["logs"] = {
    subscribeLogs(athleteId, from, to, onData) {
      return subscribe(
        () => sortedLogs(logs.filter((l) => l.athleteId === athleteId && inRange(l.date, { from, to }))),
        onData,
      );
    },
    async getLog(athleteId, date, id) {
      return logs.find((l) => l.athleteId === athleteId && l.date === date && l.id === id) ?? null;
    },
    async createLog(input: CreateLogInput) {
      const log = newRunLog(input, nextId("log"), Date.now());
      logs = [...logs, log];
      changed();
      return log;
    },
    async updateLog(athleteId, date, id, patch: LogPatch) {
      const current = logs.find((l) => l.athleteId === athleteId && l.date === date && l.id === id);
      if (!current) throw new Error("That run was not found.");
      const next = editRunLog(current, patch, Date.now());
      logs = logs.map((l) => (l === current ? next : l));
      changed();
      return next;
    },
    async deleteLog(athleteId, date, id) {
      logs = logs.filter((l) => !(l.athleteId === athleteId && l.date === date && l.id === id));
      changed();
    },
  };

  const sortedStrength = (list: StrengthSession[]) => [...list].sort((a, b) => a.date.localeCompare(b.date) || a.id.localeCompare(b.id));
  const strengthPort: TrainingPorts["strength"] = {
    subscribe(athleteId, from, to, onData) {
      return subscribe(
        () => sortedStrength(strength.filter((s) => s.athleteId === athleteId && inRange(s.date, { from, to }))),
        onData,
      );
    },
    async create(input: StrengthCreateInput) {
      const session = newStrengthSession(input, nextId("strength"), Date.now());
      strength = [...strength, session];
      changed();
      return session;
    },
    async update(athleteId, date, id, patch: StrengthPatch) {
      const current = strength.find((s) => s.athleteId === athleteId && s.date === date && s.id === id);
      if (!current) throw new Error("That session was not found.");
      const next = editStrengthSession(current, patch, Date.now());
      strength = strength.map((s) => (s === current ? next : s));
      changed();
      return next;
    },
    async delete(athleteId, date, id) {
      strength = strength.filter((s) => !(s.athleteId === athleteId && s.date === date && s.id === id));
      changed();
    },
  };

  return { plans: planPort, planEdit, logs: logPort, strength: strengthPort, notes: notesPort };
}
