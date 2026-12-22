// Collapsing: a new notification of one kind with one link, within five minutes of an unread notification of
// the same kind and link, updates that notification instead of adding another. Pure.
//
// The window is measured from the notification's creation, not its last update, so a long run of messages gives
// at most one new notification every five minutes. The updated notification keeps its place in the bell.
import type { AppNotification, NotificationKind } from "@milesstill/messaging";

export const COLLAPSE_WINDOW_MS = 5 * 60 * 1000;

/** The newest notifications read to look for one to collapse into. Push keys sort by time, so these are the latest. */
export const COLLAPSE_SCAN_LIMIT = 50;

export type StoredNotification = Pick<AppNotification, "kind" | "createdAt"> & { readAt?: number | null; link?: string };

/**
 * The key and record of an unread notification this one collapses into, or undefined when none qualifies.
 * `records` maps notification id to record, as the database returns them.
 */
export function findCollapsible(
  records: Readonly<Record<string, StoredNotification>>,
  candidate: { kind: NotificationKind; link: string; now: number },
  windowMs = COLLAPSE_WINDOW_MS,
): { id: string; record: StoredNotification } | undefined {
  const matches = Object.entries(records)
    .filter(
      ([, record]) =>
        record.kind === candidate.kind &&
        record.link === candidate.link &&
        !record.readAt &&
        candidate.now >= record.createdAt &&
        candidate.now - record.createdAt < windowMs,
    )
    .sort(([, a], [, b]) => b.createdAt - a.createdAt);
  const [id, record] = matches[0] ?? [];
  return id === undefined || record === undefined ? undefined : { id, record };
}

/** A notification id that sorts by time (the bell lists newest first, and the scan reads the newest keys). */
export function notificationIdAt(now: number, unique: string): string {
  return `${String(now).padStart(15, "0")}-${unique}`;
}
