// Notification records for the bell (HLD section 9.1). Plain JSON-safe types. Timestamps are epoch milliseconds.
// Notifications are written by a function. The owner only reads them and marks them read or dismissed.

/** `notifications/{uid}/{notificationId}`. In-app only (OQ-07). */
export const NOTIFICATION_KINDS = ["plan", "import", "injury", "note"] as const;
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

export function isNotificationKind(value: unknown): value is NotificationKind {
  return typeof value === "string" && (NOTIFICATION_KINDS as readonly string[]).includes(value);
}

export function isUnread(notification: Pick<AppNotification, "readAt">): boolean {
  return notification.readAt === undefined;
}

export function isDismissed(notification: Pick<AppNotification, "dismissedAt">): boolean {
  return notification.dismissedAt !== undefined;
}
