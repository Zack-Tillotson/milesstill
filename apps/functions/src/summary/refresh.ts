// Recomputes one coach's dashboard summary for one athlete from the database (FR-006). Every trigger calls this,
// and it reads the whole window each time, so a burst of changes needs no counters and no ordering (the last write
// holds the state read by the last read).
import { athleteCoachPath, clientSummaryPath, conversationMessagesPath, injuriesPath, logCommentsPath, logsPath, relationshipPath, strengthSessionsPath, workoutsPath } from "@milesstill/firebase/paths";
import type { Relationship } from "@milesstill/coaching";
import { isSeverity } from "@milesstill/wellbeing/model";
import { addDays, type DateKey } from "@milesstill/shared";
import type { PlannedWorkout, RunLog, StrengthSession } from "@milesstill/training/model";
import { readPath } from "../lib/accounts";
import type { Deps } from "../lib/deps";
import { COMMENT_WINDOW_DAYS, SUMMARY_WINDOW_DAYS, computeClientSummary, utcDateKey, type SummaryComment, type SummaryMessage } from "./clientSummary";

/** How many of the newest messages the summary reads. Older ones cannot change an unread count in practice. */
export const SUMMARY_MESSAGE_LIMIT = 200;

export type SummaryOutcome = "updated" | "no-coach" | "inactive";

type Dated<T> = Record<DateKey, Record<string, T> | null>;

function flatten<T>(byDate: Dated<T> | null, keep: (date: DateKey) => boolean = () => true): Array<T & { date: DateKey; id: string }> {
  const out: Array<T & { date: DateKey; id: string }> = [];
  for (const [date, byId] of Object.entries(byDate ?? {})) {
    if (!keep(date)) continue;
    for (const [id, value] of Object.entries(byId ?? {})) out.push({ ...(value as T), date, id });
  }
  return out;
}

/**
 * Writes `coachDashboards/{coachId}/{athleteId}`. The coach is `coachIdHint` when a trigger knows it (a relationship
 * write), else the athlete's `athleteCoach` entry. Nothing is written when there is no active relationship.
 */
export async function refreshClientSummary(deps: Pick<Deps, "db" | "now">, athleteId: string, coachIdHint?: string): Promise<SummaryOutcome> {
  const coachId = coachIdHint ?? (await readPath(deps.db, athleteCoachPath(athleteId)));
  if (typeof coachId !== "string" || coachId.length === 0) return "no-coach";

  const relationship = (await readPath(deps.db, relationshipPath(coachId, athleteId))) as Relationship | null;
  if (!relationship || relationship.status !== "active") return "inactive";

  const now = deps.now();
  const today = utcDateKey(now);
  const windowStart = addDays(today, -SUMMARY_WINDOW_DAYS);
  const windowEnd = addDays(today, -1);
  const commentsFrom = addDays(today, -COMMENT_WINDOW_DAYS + 1);

  const workouts = (await deps.db.ref(workoutsPath(athleteId)).orderByKey().startAt(windowStart).endAt(windowEnd).get()).val() as Dated<PlannedWorkout> | null;
  const logs = (await deps.db.ref(logsPath(athleteId)).orderByKey().startAt(commentsFrom).endAt(today).get()).val() as Dated<RunLog> | null;
  const newestLog = (await deps.db.ref(logsPath(athleteId)).orderByKey().limitToLast(1).get()).val() as Dated<RunLog> | null;
  const messages = (await deps.db.ref(conversationMessagesPath(athleteId)).orderByKey().limitToLast(SUMMARY_MESSAGE_LIMIT).get()).val() as Record<
    string,
    SummaryMessage
  > | null;

  const strengthByDate = (await deps.db.ref(strengthSessionsPath(athleteId)).orderByKey().startAt(windowStart).endAt(windowEnd).get()).val() as Dated<StrengthSession> | null;
  const injuries = (await readPath(deps.db, injuriesPath(athleteId))) as Record<string, { status?: unknown; severity?: unknown }> | null;

  const recentLogs = flatten(logs);
  const logsInWindow = recentLogs.filter((entry) => entry.date >= windowStart && entry.date <= windowEnd) as RunLog[];
  const commentLists = await Promise.all(
    recentLogs.map(async (entry) => {
      const byId = (await readPath(deps.db, logCommentsPath(athleteId, entry.id))) as Record<string, { authorId: string; createdAt: number }> | null;
      return Object.values(byId ?? {}).map((comment) => ({ logId: entry.id, authorId: comment.authorId, createdAt: comment.createdAt }) satisfies SummaryComment);
    }),
  );

  const newestDates = Object.keys(newestLog ?? {}).sort();
  const summary = computeClientSummary({
    athleteId,
    coachId,
    athleteDisplayName: relationship.athleteDisplayName,
    today,
    now,
    workouts7d: flatten(workouts) as PlannedWorkout[],
    logs7d: logsInWindow,
    lastLogDate: newestDates[newestDates.length - 1],
    messages: Object.values(messages ?? {}),
    comments: commentLists.flat(),
    strengthSessions7d: flatten(strengthByDate),
    injuries: Object.values(injuries ?? {}).flatMap((injury) =>
      (injury.status === "open" || injury.status === "healed") && isSeverity(injury.severity) ? [{ status: injury.status, severity: injury.severity }] : [],
    ),
  });

  await deps.db.ref(clientSummaryPath(coachId, athleteId)).set(summary);
  return "updated";
}

/** Removes the row when a relationship ends (FR-004). */
export async function removeClientSummary(deps: Pick<Deps, "db">, athleteId: string, coachId: string): Promise<void> {
  await deps.db.ref(clientSummaryPath(coachId, athleteId)).remove();
}
