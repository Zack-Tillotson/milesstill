// The notification port, on the Firebase Realtime Database (HLD 10.5, D-076). Functions create notifications; the owner
// only reads them and marks them read or dismissed, and the rules allow exactly those writes.
import type { DataDeps } from "../data";
import { notificationPath, notificationsPath } from "../paths";
import { isNotificationKind, type AppNotification, type MessagingPorts } from "@milesstill/messaging";
import { databaseStore, type MessagingStore } from "./store";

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
export function messagingPortsOver(store: MessagingStore, _uid: string): MessagingPorts {
  return {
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
