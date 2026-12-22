// The messaging ports, on the Firebase Realtime Database (HLD 10.5, D-076). Sending is a direct write under the rules:
// one multi-path update writes the message and the conversation meta together, so they cannot disagree.
import type { DataDeps } from "../data";
import {
  athleteCoachPath,
  conversationMetaPath,
  conversationMessagesPath,
  logCommentPath,
  logCommentsPath,
  messagePath,
  notificationPath,
  notificationsPath,
} from "../paths";
import {
  checkComment,
  checkMessageText,
  COMMENT_MAX_LENGTH,
  MESSAGE_MAX_LENGTH,
  isNotificationKind,
  messageRecord,
  metaAfterMessage,
  type AppNotification,
  type LogComment,
  type Message,
  type MessagingPorts,
} from "@milesstill/messaging";
import { attachmentsFromRecord, attachmentsToRecord } from "@milesstill/media/model";
import { databaseStore, type MessagingStore } from "./store";

/** The display name stored on a comment is at most this long, the same limit as the rules. */
const AUTHOR_NAME_MAX_LENGTH = 100;

type Raw = { [key: string]: unknown };

function isRecord(value: unknown): value is Raw {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/** The children of a path as a list. Malformed children (someone else's bad data) are skipped, not shown. */
function children<T>(value: unknown, parse: (id: string, raw: Raw) => T | null): T[] {
  if (!isRecord(value)) return [];
  const out: T[] = [];
  for (const [id, raw] of Object.entries(value)) {
    if (!isRecord(raw)) continue;
    const parsed = parse(id, raw);
    if (parsed) out.push(parsed);
  }
  return out;
}

function parseMessage(id: string, raw: Raw): Message | null {
  if (typeof raw.senderId !== "string" || typeof raw.text !== "string" || typeof raw.sentAt !== "number") return null;
  return { id, senderId: raw.senderId, text: raw.text, sentAt: raw.sentAt };
}

function parseComment(id: string, raw: Raw): LogComment | null {
  if (typeof raw.authorId !== "string" || typeof raw.authorDisplayName !== "string" || typeof raw.createdAt !== "number") return null;
  // The text is missing from a comment that is only photos.
  const text = typeof raw.text === "string" ? raw.text : "";
  const attachments = attachmentsFromRecord(raw.attachments);
  if (text.length === 0 && attachments.length === 0) return null;
  return {
    id,
    authorId: raw.authorId,
    authorDisplayName: raw.authorDisplayName,
    text,
    ...(attachments.length > 0 ? { attachments } : {}),
    createdAt: raw.createdAt,
  };
}

function parseNotification(id: string, raw: Raw): AppNotification | null {
  if (!isNotificationKind(raw.kind) || typeof raw.title !== "string" || typeof raw.createdAt !== "number") return null;
  const notification: AppNotification = { id, kind: raw.kind, title: raw.title, createdAt: raw.createdAt };
  if (typeof raw.body === "string") notification.body = raw.body;
  if (typeof raw.link === "string") notification.link = raw.link;
  if (typeof raw.readAt === "number") notification.readAt = raw.readAt;
  if (typeof raw.dismissedAt === "number") notification.dismissedAt = raw.dismissedAt;
  return notification;
}

/** The messaging ports over a store, for the signed-in user `uid`. The app uses createMessagingPorts; tests use this. */
export function messagingPortsOver(store: MessagingStore, uid: string): MessagingPorts {
  return {
    conversations: {
      async getCoachId(athleteId) {
        const coachId = await store.read(athleteCoachPath(athleteId));
        return typeof coachId === "string" && coachId.length > 0 ? coachId : null;
      },

      subscribeMessages(athleteId, limit, onMessages, onError) {
        return store.watch(
          conversationMessagesPath(athleteId),
          { limit },
          (value) => onMessages(children(value, parseMessage).sort((a, b) => a.sentAt - b.sentAt)),
          onError ?? (() => undefined),
        );
      },

      async send({ athleteId, text }) {
        const checked = checkMessageText(text, MESSAGE_MAX_LENGTH);
        if (!checked.ok) throw new Error(checked.reason === "empty" ? "Write a message first." : "That message is too long.");

        // The coach is fixed for the athlete, so the meta can be written in full with the message.
        const coachId = await store.read(athleteCoachPath(athleteId));
        if (typeof coachId !== "string" || coachId.length === 0) {
          throw new Error("This athlete has no coach yet, so there is nobody to message.");
        }

        const sentAt = Date.now();
        const id = store.newKey(conversationMessagesPath(athleteId));
        const message = messageRecord({ id, senderId: uid, text: checked.text, sentAt });
        await store.write({
          [messagePath(athleteId, id)]: message,
          [conversationMetaPath(athleteId)]: metaAfterMessage({ athleteId, coachId }, uid, sentAt),
        });
        return message;
      },
    },

    comments: {
      subscribe(athleteId, logId, onComments, onError) {
        return store.watch(
          logCommentsPath(athleteId, logId),
          {},
          (value) => onComments(children(value, parseComment).sort((a, b) => a.createdAt - b.createdAt)),
          onError ?? (() => undefined),
        );
      },

      async add({ athleteId, logId, text, authorDisplayName, attachments = [] }) {
        const checked = checkComment(text, attachments, COMMENT_MAX_LENGTH);
        if (!checked.ok) throw new Error(checked.reason === "empty" ? "Write a comment, or add a photo." : "That comment is too long.");
        const name = authorDisplayName.trim().slice(0, AUTHOR_NAME_MAX_LENGTH);
        if (name.length === 0) throw new Error("A comment needs a name.");

        const id = store.newKey(logCommentsPath(athleteId, logId));
        const comment: LogComment = {
          id,
          authorId: uid,
          authorDisplayName: name,
          text: checked.text,
          ...(attachments.length > 0 ? { attachments: [...attachments] } : {}),
          createdAt: Date.now(),
        };
        // The text is left out when there is none, and the photos are stored as a map by slot, which the rules can check.
        const { text: _text, attachments: _photos, ...rest } = comment;
        await store.write({
          [logCommentPath(athleteId, logId, id)]: {
            ...rest,
            ...(checked.text ? { text: checked.text } : {}),
            ...(attachments.length > 0 ? { attachments: attachmentsToRecord(attachments) } : {}),
          },
        });
        return comment;
      },
    },

    notifications: {
      subscribe(userId, onNotifications, onError) {
        return store.watch(
          notificationsPath(userId),
          {},
          (value) => onNotifications(children(value, parseNotification).sort((a, b) => b.createdAt - a.createdAt)),
          onError ?? (() => undefined),
        );
      },

      async markRead(userId, notificationId) {
        // Only readAt is written, so the rules can allow the owner to set it and nothing else.
        await store.write({ [`${notificationPath(userId, notificationId)}/readAt`]: Date.now() });
      },

      async dismiss(userId, notifications) {
        if (notifications.length === 0) return;
        // One write for all of them. An unread one gets readAt in the same write, because the rules allow dismissedAt
        // only once readAt is there. A read one keeps the readAt it has, which the rules do not let the owner change.
        const now = Date.now();
        const writes: Record<string, number> = {};
        for (const { id, readAt } of notifications) {
          const base = notificationPath(userId, id);
          if (readAt === undefined) writes[`${base}/readAt`] = now;
          writes[`${base}/dismissedAt`] = now;
        }
        await store.write(writes);
      },
    },
  };
}

/** The messaging ports for the Firebase database, for the signed-in user. Mounted by apps/web (DataProviders). */
export function createMessagingPorts(deps: DataDeps): MessagingPorts {
  return messagingPortsOver(databaseStore(deps.db), deps.uid);
}
