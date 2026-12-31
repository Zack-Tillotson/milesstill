// In-memory messaging ports for stories, tests, and demo mode. They behave like the database: writes are visible to
// live subscribers at once, and reads and writes are asynchronous.
import type { AppNotification } from "../model/records";
import type { MessagingPorts, Unsubscribe } from "../ports";
import { demoMessaging, type MemoryBehaviour, type MessagingSeed } from "./demo";

type Listener = () => void;

/**
 * The memory ports. Pass a partial seed to replace parts of the demo (for example `notifications: {}` for an empty bell).
 * `currentUserId` is the signed-in user, whose notifications the port changes.
 */
export function createMemoryMessagingPorts(seed?: Partial<MessagingSeed>): MessagingPorts {
  const data: MessagingSeed = { ...demoMessaging, ...seed };
  const behavior: Required<MemoryBehaviour> = { reads: "ok", writes: "ok", ...data.behavior };
  const notifications = new Map(Object.entries(data.notifications).map(([k, v]) => [k, v.map((n) => ({ ...n }))]));
  const listeners = new Map<string, Set<Listener>>();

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

  /** Runs a write under the behavior setting. */
  function behave<T>(mode: "ok" | "fail" | "pending" | "error", value: () => T): Promise<T> {
    if (mode === "pending") return new Promise<T>(() => undefined);
    if (mode === "fail" || mode === "error") return Promise.reject(new Error("Could not reach the database. Try again."));
    return Promise.resolve().then(value);
  }

  /** Live reads: the behavior decides whether the list loads, fails, or stays loading. */
  function live<T>(key: string, read: () => T, onValue: (value: T) => void, onError?: (error: Error) => void): Unsubscribe {
    if (behavior.reads === "pending") return () => undefined;
    if (behavior.reads === "error") {
      const timer = setTimeout(() => onError?.(new Error("Could not load. Try again.")), 0);
      return () => clearTimeout(timer);
    }
    return listen(key, () => onValue(read()));
  }

  const notificationKey = (uid: string) => `notifications/${uid}`;

  return {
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
        return behave(behavior.writes, () => {
          const item: AppNotification | undefined = (notifications.get(uid) ?? []).find((n) => n.id === notificationId);
          if (!item || item.readAt !== undefined) return;
          item.readAt = Date.now();
          changed(notificationKey(uid));
        });
      },
      async dismiss(uid, dismissed) {
        return behave(behavior.writes, () => {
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
