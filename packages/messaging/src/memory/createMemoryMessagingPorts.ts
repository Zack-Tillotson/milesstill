// In-memory messaging ports for stories, tests, and demo mode. They behave like the database: writes are visible to
// live subscribers at once, and reads and writes are asynchronous.
import { checkMessageText, checkComment } from "../model/text";
import { COMMENT_MAX_LENGTH, MESSAGE_MAX_LENGTH, type AppNotification, type LogComment, type Message } from "../model/records";
import { messageRecord } from "../model/conversation";
import type { MessagingPorts, Unsubscribe } from "../ports";
import { demoMessaging, type MemoryBehaviour, type MessagingSeed } from "./demo";

type Listener = () => void;

/**
 * The memory ports. Pass a partial seed to replace parts of the demo (for example `conversations: {}` for an empty
 * conversation). `currentUserId` is the signed-in user, so sends and comments are written as that user.
 */
export function createMemoryMessagingPorts(seed?: Partial<MessagingSeed>): MessagingPorts {
  const data: MessagingSeed = { ...demoMessaging, ...seed };
  const behaviour: Required<MemoryBehaviour> = { reads: "ok", writes: "ok", ...data.behaviour };
  const conversations = new Map(Object.entries(data.conversations).map(([k, v]) => [k, [...v]]));
  const comments = new Map(Object.entries(data.comments).map(([k, v]) => [k, [...v]]));
  const notifications = new Map(Object.entries(data.notifications).map(([k, v]) => [k, v.map((n) => ({ ...n }))]));
  const listeners = new Map<string, Set<Listener>>();
  let counter = 0;

  const nextId = (prefix: string) => `${prefix}${Date.now().toString(36)}${(counter++).toString(36)}`;

  /** Calls a listener when its key changes, and again on each change. Returns the unsubscribe. */
  function listen(key: string, onChange: Listener): Unsubscribe {
    const set = listeners.get(key) ?? new Set<Listener>();
    set.add(onChange);
    listeners.set(key, set);
    // The first value arrives asynchronously, as it does from the database.
    const first = setTimeout(onChange, 0);
    return () => {
      clearTimeout(first);
      set.delete(onChange);
    };
  }

  function changed(key: string) {
    for (const listener of listeners.get(key) ?? []) listener();
  }

  /** Runs a read or write under the behaviour setting. */
  function behave<T>(mode: "ok" | "fail" | "pending" | "error", value: () => T): Promise<T> {
    if (mode === "pending") return new Promise<T>(() => undefined);
    if (mode === "fail" || mode === "error") return Promise.reject(new Error("Could not reach the database. Try again."));
    return Promise.resolve().then(value);
  }

  /** Live reads: the behaviour decides whether the list loads, fails, or stays loading. */
  function live<T>(key: string, read: () => T, onValue: (value: T) => void, onError?: (error: Error) => void): Unsubscribe {
    if (behaviour.reads === "pending") return () => undefined;
    if (behaviour.reads === "error") {
      const timer = setTimeout(() => onError?.(new Error("Could not load. Try again.")), 0);
      return () => clearTimeout(timer);
    }
    return listen(key, () => onValue(read()));
  }

  const conversationKey = (athleteId: string) => `conversations/${athleteId}`;
  const commentKey = (athleteId: string, logId: string) => `comments/${athleteId}/${logId}`;
  const notificationKey = (uid: string) => `notifications/${uid}`;

  return {
    conversations: {
      getCoachId: (athleteId) => Promise.resolve(data.coaches[athleteId] ?? null),
      subscribeMessages(athleteId, limit, onMessages, onError) {
        return live(
          conversationKey(athleteId),
          () => [...(conversations.get(athleteId) ?? [])].sort((a, b) => a.sentAt - b.sentAt).slice(-limit),
          onMessages,
          onError,
        );
      },
      async send({ athleteId, text }) {
        const coachId = data.coaches[athleteId];
        if (!coachId) throw new Error("This athlete has no coach yet, so there is nobody to message.");
        const checked = checkMessageText(text, MESSAGE_MAX_LENGTH);
        if (!checked.ok) throw new Error(checked.reason === "empty" ? "Write a message first." : "That message is too long.");
        return behave(behaviour.writes, () => {
          const message = messageRecord({ id: nextId("m"), senderId: data.currentUserId, text: checked.text, sentAt: Date.now() });
          conversations.set(athleteId, [...(conversations.get(athleteId) ?? []), message]);
          changed(conversationKey(athleteId));
          return message;
        });
      },
    },
    comments: {
      subscribe(athleteId, logId, onComments, onError) {
        return live(
          commentKey(athleteId, logId),
          () => [...(comments.get(`${athleteId}/${logId}`) ?? [])].sort((a, b) => a.createdAt - b.createdAt),
          onComments,
          onError,
        );
      },
      async add({ athleteId, logId, text, authorDisplayName, attachments = [] }) {
        const checked = checkComment(text, attachments, COMMENT_MAX_LENGTH);
        if (!checked.ok) throw new Error(checked.reason === "empty" ? "Write a comment, or add a photo." : "That comment is too long.");
        return behave(behaviour.writes, () => {
          const key = `${athleteId}/${logId}`;
          const comment: LogComment = {
            id: nextId("c"),
            authorId: data.currentUserId,
            authorDisplayName,
            text: checked.text,
            ...(attachments.length > 0 ? { attachments: [...attachments] } : {}),
            createdAt: Date.now(),
          };
          comments.set(key, [...(comments.get(key) ?? []), comment]);
          changed(commentKey(athleteId, logId));
          return comment;
        });
      },
    },
    notifications: {
      subscribe(uid, onNotifications, onError) {
        return live(
          notificationKey(uid),
          () => (notifications.get(uid) ?? []).map((n) => ({ ...n })).sort((a, b) => b.createdAt - a.createdAt),
          onNotifications,
          onError,
        );
      },
      async markRead(uid, notificationId) {
        return behave(behaviour.writes, () => {
          const item: AppNotification | undefined = (notifications.get(uid) ?? []).find((n) => n.id === notificationId);
          if (!item || item.readAt !== undefined) return;
          item.readAt = Date.now();
          changed(notificationKey(uid));
        });
      },
      async dismiss(uid, dismissed) {
        return behave(behaviour.writes, () => {
          const now = Date.now();
          const ids = new Set(dismissed.map((n) => n.id));
          for (const item of notifications.get(uid) ?? []) {
            if (!ids.has(item.id) || item.dismissedAt !== undefined) continue;
            item.readAt ??= now;
            item.dismissedAt = now;
          }
          changed(notificationKey(uid));
        });
      },
    },
  };
}
