// Notification rules for the bell. Pure: no React, no I/O.
import { isDismissed, isUnread, type AppNotification } from "./records";

/** How many notifications the bell lists. The rest are kept but not shown. */
export const BELL_LIST_LIMIT = 20;

/** The notifications the owner has not dismissed. Dismissed ones stay in the database but are not shown. */
export function visibleNotifications<T extends Pick<AppNotification, "dismissedAt">>(notifications: readonly T[]): T[] {
  return notifications.filter((n) => !isDismissed(n));
}

/** The number the bell badge shows: unread notifications that are not dismissed. */
export function countUnread(notifications: readonly Pick<AppNotification, "readAt" | "dismissedAt">[]): number {
  return visibleNotifications(notifications).filter(isUnread).length;
}

/** Newest first, so the latest item is at the top of the bell. */
export function sortNewestFirst<T extends Pick<AppNotification, "createdAt">>(notifications: readonly T[]): T[] {
  return [...notifications].sort((a, b) => b.createdAt - a.createdAt);
}

/** The items the bell lists: the newest, up to the list limit, leaving out the dismissed ones. */
export function bellItems<T extends Pick<AppNotification, "createdAt" | "dismissedAt">>(
  notifications: readonly T[],
  limit = BELL_LIST_LIMIT,
): T[] {
  return sortNewestFirst(visibleNotifications(notifications)).slice(0, limit);
}
