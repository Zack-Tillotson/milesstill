// What the API reads for an athlete (D-124): the week, the plan, runs, strength, notes, injuries, races and messages. The same
// functions serve an athlete reading their own data and a coach reading an athlete's, once the relationship is checked.
// Values are as stored: distances in meters, durations in seconds, times in epoch milliseconds, days as YYYY-MM-DD.
import {
  athleteCoachPath,
  conversationMessagesPath,
  injuriesPath,
  injuryUpdatesPath,
  logCommentsPath,
  logsPath,
  plansPath,
  raceEventsPath,
  reflectionsPath,
  strengthSessionsPath,
  workoutsPath,
} from "@milesstill/firebase/paths";
import { activePlanFor, type Plan } from "@milesstill/training/model";
import type { DateKey } from "@milesstill/shared";
import type { Deps } from "../../lib/deps";
import { utcDateKey } from "../../summary/clientSummary";
import { readDated } from "./common";

type Range = { from: DateKey; to: DateKey };

export async function readLogs(deps: Deps, athleteId: string, range: Range) {
  return readDated<object>(deps, logsPath(athleteId), range);
}

export async function readStrength(deps: Deps, athleteId: string, range: Range) {
  return readDated<object>(deps, strengthSessionsPath(athleteId), range);
}

/** The week: planned workouts, runs and strength sessions, each in date order. */
export async function readWeek(deps: Deps, athleteId: string, range: Range) {
  const [workouts, logs, strength] = await Promise.all([
    readDated<object>(deps, workoutsPath(athleteId), range),
    readLogs(deps, athleteId, range),
    readStrength(deps, athleteId, range),
  ]);
  return { workouts, logs, strength };
}

/** Day notes (the check-in) by day. A day with no note is absent. */
export async function readNotes(deps: Deps, athleteId: string, range: Range) {
  const byDate = ((await deps.db.ref(reflectionsPath(athleteId)).orderByKey().startAt(range.from).endAt(range.to).get()).val() ?? {}) as Record<string, object>;
  return Object.keys(byDate)
    .sort()
    .map((date) => ({ date, ...byDate[date] }));
}

/** Every plan assigned to the athlete, and the one that covers today. */
export async function readPlans(deps: Deps, athleteId: string) {
  const stored = ((await deps.db.ref(plansPath(athleteId)).get()).val() ?? {}) as Record<string, Omit<Plan, "id" | "athleteId">>;
  const plans = Object.entries(stored)
    .map(([id, plan]) => ({ ...plan, id, athleteId }) as Plan)
    .sort((a, b) => b.updatedAt - a.updatedAt);
  return { plans, active: activePlanFor(plans, utcDateKey(deps.now())) };
}

/** The athlete's injuries with their history, open ones first. */
export async function readInjuries(deps: Deps, athleteId: string) {
  const stored = ((await deps.db.ref(injuriesPath(athleteId)).get()).val() ?? {}) as Record<string, { status?: string; updatedAt?: number }>;
  const injuries = await Promise.all(
    Object.entries(stored).map(async ([id, injury]) => {
      const updates = ((await deps.db.ref(injuryUpdatesPath(athleteId, id)).get()).val() ?? {}) as Record<string, { createdAt?: number }>;
      return {
        ...injury,
        id,
        athleteId,
        updates: Object.entries(updates)
          .map(([updateId, update]) => ({ ...update, id: updateId }))
          .sort((a, b) => (a.createdAt ?? 0) - (b.createdAt ?? 0)),
      };
    }),
  );
  return injuries.sort((a, b) => Number(b.status === "open") - Number(a.status === "open") || (b.updatedAt ?? 0) - (a.updatedAt ?? 0));
}

export async function readRaces(deps: Deps, athleteId: string) {
  const stored = ((await deps.db.ref(raceEventsPath(athleteId)).get()).val() ?? {}) as Record<string, { date?: string; checkIns?: Record<string, object> }>;
  return Object.entries(stored)
    .map(([id, event]) => {
      const { checkIns, ...rest } = event;
      return { ...rest, id, athleteId, checkIns: Object.entries(checkIns ?? {}).map(([checkInId, checkIn]) => ({ ...checkIn, id: checkInId })) };
    })
    .sort((a, b) => String(b.date).localeCompare(String(a.date)));
}

/** The newest messages of the athlete's conversation with their coach, oldest first. */
export async function readMessages(deps: Deps, athleteId: string, limit: number) {
  const stored = ((await deps.db.ref(conversationMessagesPath(athleteId)).orderByKey().limitToLast(limit).get()).val() ?? {}) as Record<string, { sentAt?: number }>;
  const coachId = (await deps.db.ref(athleteCoachPath(athleteId)).get()).val();
  const messages = Object.entries(stored)
    .map(([id, message]) => ({ ...message, id }))
    .sort((a, b) => (a.sentAt ?? 0) - (b.sentAt ?? 0));
  return { coachId: typeof coachId === "string" ? coachId : null, messages };
}

export async function readComments(deps: Deps, athleteId: string, logId: string) {
  const stored = ((await deps.db.ref(logCommentsPath(athleteId, logId)).get()).val() ?? {}) as Record<string, { createdAt?: number }>;
  return Object.entries(stored)
    .map(([id, comment]) => ({ ...comment, id }))
    .sort((a, b) => (a.createdAt ?? 0) - (b.createdAt ?? 0));
}
