import type { Attachment } from "@milesstill/media/model";

// Messaging records (HLD sections 9.1 and 10.5). Plain JSON-safe types. Timestamps are epoch milliseconds.
// Messages, comments, and notifications are direct database writes under the rules (D-076), except
// notifications, which a function writes.

/** `conversations/{athleteId}/meta`. One conversation per athlete; their coach is fixed. */
export type ConversationMeta = {
  athleteId: string;
  coachId: string;
  lastMessageAt: number;
  lastMessageBy: string;
};

/** `conversations/{athleteId}/messages/{messageId}`. */
export type Message = {
  id: string;
  senderId: string;
  text: string;
  sentAt: number;
};

/** `comments/{athleteId}/{logId}/{commentId}`. A comment on one run, from the athlete or their coach. */
export type LogComment = {
  id: string;
  authorId: string;
  authorDisplayName: string;
  /** What was written. Empty for a comment that is only photos. */
  text: string;
  /** Photos on the comment (D-116). Absent when there are none. */
  attachments?: Attachment[];
  createdAt: number;
};

/** `notifications/{uid}/{notificationId}`. In-app only (OQ-07). */
export const NOTIFICATION_KINDS = ["message", "comment", "plan", "import", "injury", "note"] as const;
export type NotificationKind = (typeof NOTIFICATION_KINDS)[number];

export type AppNotification = {
  id: string;
  kind: NotificationKind;
  title: string;
  body?: string;
  link?: string;
  createdAt: number;
  /** When the owner read it. Set once. */
  readAt?: number;
  /** When the owner dismissed it, which takes it off the bell. Set once, and only after readAt. The record stays. */
  dismissedAt?: number;
};

export const MESSAGE_MAX_LENGTH = 4000;
export const COMMENT_MAX_LENGTH = 2000;

export function isNotificationKind(value: unknown): value is NotificationKind {
  return typeof value === "string" && (NOTIFICATION_KINDS as readonly string[]).includes(value);
}

function isTextWithin(text: unknown, max: number): boolean {
  if (typeof text !== "string") return false;
  const length = text.trim().length;
  return length >= 1 && length <= max;
}

/** A message has text, not only spaces, and is within the length limit. */
export function isValidMessageText(text: unknown): text is string {
  return isTextWithin(text, MESSAGE_MAX_LENGTH);
}

/** A comment has text, not only spaces, and is within the length limit. */
export function isValidCommentText(text: unknown): text is string {
  return isTextWithin(text, COMMENT_MAX_LENGTH);
}

/** Only the athlete and their coach take part in a conversation (D-076). */
export function isConversationParticipant(meta: Pick<ConversationMeta, "athleteId" | "coachId">, uid: string): boolean {
  return uid === meta.athleteId || uid === meta.coachId;
}

export function isUnread(notification: Pick<AppNotification, "readAt">): boolean {
  return notification.readAt === undefined;
}

export function isDismissed(notification: Pick<AppNotification, "dismissedAt">): boolean {
  return notification.dismissedAt !== undefined;
}
