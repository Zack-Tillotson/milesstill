// Notification rules for the bell. Pure: no React, no I/O.
import { isUnread, type AppNotification } from "./records";

/** How many notifications the bell lists. The rest are kept but not shown. */
export const BELL_LIST_LIMIT = 20;

/** The number the bell badge shows: unread notifications only. */
export function countUnread(notifications: readonly Pick<AppNotification, "readAt">[]): number {
  return notifications.filter(isUnread).length;
}

/** Newest first, so the latest item is at the top of the bell. */
export function sortNewestFirst<T extends Pick<AppNotification, "createdAt">>(notifications: readonly T[]): T[] {
  return [...notifications].sort((a, b) => b.createdAt - a.createdAt);
}

/** The items the bell lists: the newest, up to the list limit. */
export function bellItems<T extends Pick<AppNotification, "createdAt">>(notifications: readonly T[], limit = BELL_LIST_LIMIT): T[] {
  return sortNewestFirst(notifications).slice(0, limit);
}
