// Writes one in-app notification (OQ-07, HLD 10.5). The database work is here; the text is built by texts.ts and
// the collapse rule is in collapse.ts. Functions only: clients read notifications and set `readAt`, nothing else.
import { notificationPath, notificationsPath } from "@milesstill/firebase/paths";
import type { AppNotification } from "@milesstill/messaging";
import { clean } from "../lib/accounts";
import type { Deps } from "../lib/deps";
import { COLLAPSE_SCAN_LIMIT, findCollapsible, notificationIdAt, type StoredNotification } from "./collapse";
import type { NotificationDraft } from "./texts";

export type WriteOutcome = "created" | "collapsed";

/**
 * Adds the notification for `uid`. A collapsible draft updates the unread notification of the same kind and link
 * from the last five minutes, if there is one (its text becomes the collapsed text), and adds nothing.
 */
export async function writeNotification(deps: Pick<Deps, "db" | "now" | "newId">, uid: string, draft: NotificationDraft): Promise<WriteOutcome> {
  const now = deps.now();

  if (draft.collapsible) {
    const recent = ((await deps.db.ref(notificationsPath(uid)).orderByKey().limitToLast(COLLAPSE_SCAN_LIMIT).get()).val() ?? {}) as Record<
      string,
      StoredNotification
    >;
    const target = findCollapsible(recent, { kind: draft.kind, link: draft.link, now });
    if (target) {
      const text = draft.collapsedText ?? draft.text;
      await deps.db.ref(notificationPath(uid, target.id)).update({ title: text.title, body: text.body ?? null });
      return "collapsed";
    }
  }

  const id = notificationIdAt(now, deps.newId());
  const record: AppNotification = clean({
    id,
    kind: draft.kind,
    title: draft.text.title,
    body: draft.text.body,
    link: draft.link,
    createdAt: now,
  });
  await deps.db.ref(notificationPath(uid, id)).set(record);
  return "created";
}
