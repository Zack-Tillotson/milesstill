// In-memory training ports for tests, Storybook and the demo mode. Same rules as the database adapter,
// because both call the pure functions in model/. Calls resolve on the next tick, like a network call would.
import { dateKeyOf } from "@milesstill/shared";
import type { TrainingPorts, SaveDraftInput, SaveDraftResult, AssignResult, DeleteDraftResult, RemovePlanResult, Unsubscribe } from "../ports";
import { activePlanFor, buildPlanDraft } from "../model/plan";
import type { DayNotes } from "../model/notes";
import { editRunLog, newRunLog, type CreateLogInput, type LogPatch } from "../model/runLog";
import { editStrengthSession, newStrengthSession, type StrengthCreateInput, type StrengthPatch } from "../model/strengthLog";
import { inRange } from "../model/week";
import { isValidPlanRange, type Plan, type PlanDraft, type PlannedWorkout, type RunLog, type StrengthSession } from "../model/records";

/** Starting data. Every list is optional. Missing lists are empty. */
export type TrainingSeed = {
  /** The coach whose drafts the authoring port reads and writes. */
  coachId?: string;
  plans?: Plan[];
  workouts?: PlannedWorkout[];
  logs?: RunLog[];
  /** Strength sessions (D-123). */
  strength?: StrengthSession[];
  drafts?: PlanDraft[];
  /** The athlete's notes, keyed by athlete and date. */
  notes?: { athleteId: string; date: string; notes: DayNotes }[];
};

type Listener = () => void;

export function createMemoryTrainingPorts(seed: TrainingSeed = {}): TrainingPorts {
  const coachId = seed.coachId ?? "coach";
  let plans: Plan[] = [...(seed.plans ?? [])];
  let workouts: PlannedWorkout[] = [...(seed.workouts ?? [])];
  let logs: RunLog[] = [...(seed.logs ?? [])];
  let strength: StrengthSession[] = [...(seed.strength ?? [])];
  let drafts: PlanDraft[] = [...(seed.drafts ?? [])];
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

  const plansOf = (athleteId: string) =>
    plans.filter((plan) => plan.athleteId === athleteId).sort((a, b) => b.updatedAt - a.updatedAt);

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
    async getActivePlan(athleteId) {
      return activePlanFor(plansOf(athleteId), dateKeyOf(new Date()));
    },
    async listPlans(athleteId) {
      return plansOf(athleteId);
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

  const authoring: TrainingPorts["authoring"] = {
    async listDrafts(coach) {
      return drafts.filter((draft) => draft.plan.coachId === coach);
    },
    async getDraft(coach, planId) {
      return drafts.find((draft) => draft.plan.coachId === coach && draft.plan.id === planId) ?? null;
    },
    async saveDraft(input: SaveDraftInput): Promise<SaveDraftResult> {
      const planId = input.planId ?? nextId("plan");
      const existing = drafts.find((draft) => draft.plan.coachId === coachId && draft.plan.id === planId);
      const now = Date.now();
      const draft = buildPlanDraft(input, {
        coachId,
        planId,
        createdAt: existing?.plan.createdAt ?? now,
        now,
        newWorkoutId: () => nextId("workout"),
      });
      drafts = [...drafts.filter((d) => d !== existing), draft];
      changed();
      return { planId, updatedAt: now, workoutCount: Object.keys(draft.workouts).length };
    },
    async assign(planId, athleteId): Promise<AssignResult> {
      const draft = drafts.find((d) => d.plan.coachId === coachId && d.plan.id === planId);
      if (!draft) throw new Error("That plan is not a draft of this coach.");
      if (!isValidPlanRange(draft.plan.startDate, draft.plan.endDate)) throw new Error("The plan dates are not valid.");
      const now = Date.now();
      const assigned: Plan = { ...draft.plan, athleteId, updatedAt: now };
      const copies = Object.values(draft.workouts).map((w) => ({ ...w, athleteId }));
      plans = [...plans.filter((p) => !(p.athleteId === athleteId && p.id === planId)), assigned];
      workouts = [...workouts.filter((w) => !(w.athleteId === athleteId && w.planId === planId)), ...copies];
      changed();
      return { assignedAt: now, workoutCount: copies.length };
    },
    async listAssigned(athleteId) {
      return plansOf(athleteId);
    },
    async removeAssigned(athleteId, planId): Promise<RemovePlanResult> {
      const plan = plans.find((p) => p.athleteId === athleteId && p.id === planId);
      if (!plan) throw new Error("That plan is not on this athlete's plans.");
      if (plan.coachId !== coachId) throw new Error("Only the coach who assigned this plan can remove it.");
      const removed = workouts.filter((w) => w.athleteId === athleteId && w.planId === planId);
      const removedIds = new Set(removed.map((w) => w.id));
      // A matched run keeps the run and loses the match (D-126).
      let clearedRunCount = 0;
      logs = logs.map((log) => {
        if (log.athleteId !== athleteId || !log.plannedWorkoutId || !removedIds.has(log.plannedWorkoutId)) return log;
        clearedRunCount += 1;
        const { plannedWorkoutId: _id, matchedBy: _by, ...rest } = log;
        return rest;
      });
      workouts = workouts.filter((w) => !(w.athleteId === athleteId && w.planId === planId));
      plans = plans.filter((p) => !(p.athleteId === athleteId && p.id === planId));
      changed();
      return { removedAt: Date.now(), workoutCount: removed.length, clearedRunCount };
    },
    async deleteDraft(planId): Promise<DeleteDraftResult> {
      const exists = drafts.some((d) => d.plan.coachId === coachId && d.plan.id === planId);
      if (!exists) throw new Error("That draft was not found.");
      drafts = drafts.filter((d) => !(d.plan.coachId === coachId && d.plan.id === planId));
      changed();
      return { deletedAt: Date.now() };
    },
  };

  return { plans: planPort, logs: logPort, strength: strengthPort, notes: notesPort, authoring };
}
