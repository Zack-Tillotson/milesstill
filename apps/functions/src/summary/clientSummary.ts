// The coach dashboard summary for one athlete (FR-006, HLD 9.1 denormalisation). Pure: the trigger reads the
// records and passes them in, and this returns the `ClientSummary` the coach's dashboard shows.
//
// Assumptions (documented in docs/development/notes/functions2.md):
// - "Today" is the UTC calendar day. The athlete's own time zone is not stored yet.
// - The 7-day window is the seven days before today. Today is not in it: a run planned for today is not missed yet.
// - A run is a workout that is not `rest` or `strength` (isRunWorkout). Planned runs are the runs in the window. A run is
//   completed when its day has a log (dayStatusFor "done", the rule the week strip uses), and missed when its day is past
//   with no log. Two planned runs on one day count twice. A log with no planned run is not counted here.
// - Strength (D-123) is counted apart: planned strength workouts and the strength sessions in the window. A strength
//   session never completes a run, and a planned strength workout is never missed as a run, so it never raises the flag.
// - An unread message is an athlete message sent after the coach's latest message in the conversation.
// - An open injury is an injury whose status is "open". The worst is the most serious severity among them (D-116).
// - An unread comment is an athlete comment on a run, made in the last 14 days, after the coach's latest comment on
//   that run. Comments on runs that were not created in the window are not read.
import type { ClientSummary } from "@milesstill/coaching";
import { addDays, type DateKey } from "@milesstill/shared";
import { dayStatusFor, isRunWorkout, type PlannedWorkout, type RunLog, type StrengthSession } from "@milesstill/training/model";
import { worstOpenSeverity, type Injury } from "@milesstill/wellbeing/model";

export const DAY_MS = 24 * 60 * 60 * 1000;
export const SUMMARY_WINDOW_DAYS = 7;
export const COMMENT_WINDOW_DAYS = 14;

/** The seven days before `today`, oldest first. */
export function windowBeforeToday(today: DateKey, days = SUMMARY_WINDOW_DAYS): DateKey[] {
  return Array.from({ length: days }, (_, i) => addDays(today, i - days));
}

/** The UTC calendar day of an epoch-millisecond instant, as a date key. */
export function utcDateKey(ms: number): DateKey {
  return new Date(ms).toISOString().slice(0, 10);
}

export type SummaryMessage = { senderId: string; sentAt: number };
export type SummaryComment = { logId: string; authorId: string; createdAt: number };

export type ClientSummaryInput = {
  athleteId: string;
  coachId: string;
  athleteDisplayName: string;
  /** The UTC date key of today. */
  today: DateKey;
  /** Epoch milliseconds. Used for the comment window and `updatedAt`. */
  now: number;
  /** Planned workouts in (at least) the window. Other dates are ignored. */
  workouts7d: readonly PlannedWorkout[];
  /** Logs in (at least) the window. Other dates are ignored for the run counts. */
  logs7d: readonly RunLog[];
  /** The newest log date of the athlete, from any time. */
  lastLogDate?: DateKey;
  /** The newest messages of the conversation (the read is capped). Order does not matter. */
  messages: readonly SummaryMessage[];
  /** Comments on the runs logged in the last 14 days. Order does not matter. */
  comments: readonly SummaryComment[];
  /** The athlete's injuries, open and healed. Only the status and severity are read. */
  injuries?: readonly Pick<Injury, "status" | "severity">[];
  /** Strength sessions in (at least) the window (D-123). Other dates are ignored. */
  strengthSessions7d?: readonly Pick<StrengthSession, "date">[];
};

export function computeClientSummary(input: ClientSummaryInput): ClientSummary {
  const days = windowBeforeToday(input.today);
  let completedRuns7d = 0;
  let missedRuns7d = 0;
  for (const day of days) {
    const runs = input.workouts7d.filter((workout) => workout.date === day && isRunWorkout(workout)).length;
    if (runs === 0) continue;
    const status = dayStatusFor(day, input.workouts7d, input.logs7d, input.today);
    if (status === "done") completedRuns7d += runs;
    else if (status === "missed") missedRuns7d += runs;
  }

  const coachLastMessage = latest(input.messages.filter((m) => m.senderId === input.coachId).map((m) => m.sentAt));
  const unreadMessages = input.messages.filter((m) => m.senderId === input.athleteId && m.sentAt > coachLastMessage).length;

  const since = input.now - COMMENT_WINDOW_DAYS * DAY_MS;
  const coachLastComment = new Map<string, number>();
  for (const comment of input.comments) {
    if (comment.authorId !== input.coachId) continue;
    coachLastComment.set(comment.logId, Math.max(coachLastComment.get(comment.logId) ?? -Infinity, comment.createdAt));
  }
  const unreadComments = input.comments.filter(
    (comment) =>
      comment.authorId === input.athleteId &&
      comment.createdAt >= since &&
      comment.createdAt > (coachLastComment.get(comment.logId) ?? -Infinity),
  ).length;

  const strengthPlanned7d = input.workouts7d.filter((workout) => workout.type === "strength" && days.includes(workout.date)).length;
  const strengthSessions7d = (input.strengthSessions7d ?? []).filter((session) => days.includes(session.date)).length;

  const injuries = input.injuries ?? [];
  const openInjuries = injuries.filter((injury) => injury.status === "open").length;
  const worstInjury = worstOpenSeverity(injuries);

  return {
    athleteId: input.athleteId,
    displayName: input.athleteDisplayName,
    ...(input.lastLogDate ? { lastLogDate: input.lastLogDate } : {}),
    missedRuns7d,
    plannedRuns7d: completedRuns7d + missedRuns7d,
    completedRuns7d,
    // Strength is shown, never flagged (D-123): it is left out when there is none, so an athlete with none keeps the old row.
    ...(strengthPlanned7d > 0 ? { strengthPlanned7d } : {}),
    ...(strengthSessions7d > 0 ? { strengthSessions7d } : {}),
    unreadMessages,
    unreadComments,
    // Left out when there are none, so a row for an athlete with no injuries is the row it has always been.
    ...(openInjuries > 0 && worstInjury ? { openInjuries, worstInjury } : {}),
    updatedAt: input.now,
  };
}

function latest(values: readonly number[]): number {
  return values.length === 0 ? -Infinity : Math.max(...values);
}
