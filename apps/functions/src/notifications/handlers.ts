// The notification triggers' work (OQ-07). Each handler gets the event's values and the deps, and writes through
// writeNotification. The Cloud Functions wrappers are in src/triggers.ts.
import { athleteCoachPath, logsPath } from "@milestill/firebase/paths";
import type { DateKey } from "@milestill/shared";
import { displayNameOf, readPath } from "../lib/accounts";
import type { Deps } from "../lib/deps";
import { errorNameOf } from "../garmin/failure";
import { writeNotification } from "./write";
import { commentNotice, displayNameFor, importNotice, messageNotice, planNotice } from "./texts";

export type MessageValue = { senderId?: unknown; sentAt?: unknown };
export type CommentValue = { id?: unknown; authorId?: unknown; authorDisplayName?: unknown; createdAt?: unknown };

/** The coach of an athlete, or undefined when the athlete has none. */
async function coachOf(deps: Pick<Deps, "db">, athleteId: string): Promise<string | undefined> {
  const coachId = await readPath(deps.db, athleteCoachPath(athleteId));
  return typeof coachId === "string" && coachId.length > 0 ? coachId : undefined;
}

/** The date of a log, found by its id. The comment path does not carry it, so the athlete's logs are read. */
export function findLogDate(logsByDate: Readonly<Record<string, unknown>> | null, logId: string): DateKey | undefined {
  for (const [date, byId] of Object.entries(logsByDate ?? {})) {
    if (byId && typeof byId === "object" && Object.prototype.hasOwnProperty.call(byId, logId)) return date as DateKey;
  }
  return undefined;
}

/** A new message notifies the other party. Nothing is written when there is no coach, or the sender is the recipient. */
export async function handleMessageCreated(params: { athleteId: string }, message: MessageValue | null, deps: Deps): Promise<void> {
  const sender = typeof message?.senderId === "string" ? message.senderId : undefined;
  if (!sender) return;
  const athleteId = params.athleteId;
  const coachId = await coachOf(deps, athleteId);
  if (!coachId) return;

  const toCoach = sender === athleteId;
  if (!toCoach && sender !== coachId) return;
  const recipient = toCoach ? coachId : athleteId;
  if (recipient === sender) return;

  const senderName = displayNameFor(await displayNameOf(deps, sender, toCoach ? "Your athlete" : "Your coach"), toCoach ? "Your athlete" : "Your coach");
  await writeNotification(deps, recipient, messageNotice({ toCoach, athleteId, senderName }));
}

/** A new comment notifies the other party. The link opens the run (for the athlete) or the athlete's page (for the coach). */
export async function handleCommentCreated(
  params: { athleteId: string; logId: string },
  comment: CommentValue | null,
  deps: Deps,
): Promise<void> {
  const author = typeof comment?.authorId === "string" ? comment.authorId : undefined;
  if (!author) return;
  const { athleteId, logId } = params;
  const coachId = await coachOf(deps, athleteId);
  if (!coachId) return;

  const toCoach = author === athleteId;
  if (!toCoach && author !== coachId) return;
  const recipient = toCoach ? coachId : athleteId;
  if (recipient === author) return;

  const date = toCoach ? undefined : findLogDate((await deps.db.ref(logsPath(athleteId)).get()).val(), logId);
  const authorName = displayNameFor(comment?.authorDisplayName, toCoach ? "Your athlete" : "Your coach");
  await writeNotification(deps, recipient, commentNotice({ toCoach, athleteId, logId, date, authorName }));
}

/** A plan assigned to the athlete (kind `plan`). Failure here is logged and does not fail the assignment. */
export async function notifyPlanAssigned(deps: Deps, input: { athleteId: string; coachId: string; planName: string }): Promise<void> {
  try {
    const coachName = displayNameFor(await displayNameOf(deps, input.coachId, "Your coach"), "Your coach");
    await writeNotification(deps, input.athleteId, planNotice({ coachName, planName: input.planName }));
  } catch (error) {
    console.error("plan notification not written", { athleteId: input.athleteId, error: errorNameOf(error) });
  }
}

/** Runs added by an import (kind `import`). A single run links to it. */
export async function notifyImported(deps: Pick<Deps, "db" | "now" | "newId">, athleteId: string, created: readonly { id: string; date: DateKey }[]): Promise<void> {
  if (created.length === 0) return;
  const single = created.length === 1 ? created[0] : undefined;
  await writeNotification(
    deps,
    athleteId,
    importNotice({ count: created.length, date: single?.date, logId: single?.id }),
  );
}

