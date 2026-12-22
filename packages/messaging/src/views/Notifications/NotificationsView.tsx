"use client";

import type { ComponentProps } from "react";
import { useSession } from "@milesstill/identity";
import { NotificationBell } from "@milesstill/core";
import { useMessagingPorts } from "../../MessagingProvider";
import { useLive } from "../../hooks/useLive";
import { bellItems, countUnread, visibleNotifications } from "../../model/notifications";
import { isUnread, type AppNotification } from "../../model/records";

type Props = {
  /** Wraps a linked item in the app's router link. Core has no router. */
  renderLink?: ComponentProps<typeof NotificationBell>["renderLink"];
  /** Where a notification goes when it is selected. Undefined means the item is not a link. */
  hrefFor: (notification: AppNotification) => string | undefined;
};

// The bell in the shell header (OQ-07). Lists the signed-in user's notifications, with the unread count. Selecting an
// item marks it read. An item can be dismissed, and all of them cleared, which takes them off the bell. Notifications
// are created by functions; this view only reads them and sets readAt and dismissedAt.
export function NotificationsView({ renderLink, hrefFor }: Props) {
  const { uid } = useSession();
  const ports = useMessagingPorts();
  const notifications = useLive<AppNotification[]>(
    (onValue, onError) => ports.notifications.subscribe(uid, onValue, onError),
    [ports, uid],
  );

  const all = notifications.status === "ready" ? notifications.value : [];
  const items = bellItems(all).map((n) => ({
    id: n.id,
    title: n.title,
    body: n.body,
    unread: isUnread(n),
    href: hrefFor(n),
    onDismiss: () => {
      // A failed dismiss leaves the item on the bell, so the person can try again.
      ports.notifications.dismiss(uid, [n]).catch(() => undefined);
    },
    onSelect: isUnread(n)
      ? () => {
          // A failed mark leaves the item unread; the link still works.
          ports.notifications.markRead(uid, n.id).catch(() => undefined);
        }
      : undefined,
  }));

  const emptyLabel =
    notifications.status === "loading"
      ? "Loading notifications"
      : notifications.status === "error"
        ? "Notifications are not available right now"
        : "No notifications";

  return (
    <NotificationBell
      count={countUnread(all)}
      items={items}
      label="Notifications"
      emptyLabel={emptyLabel}
      renderLink={renderLink}
      onClearAll={() => {
        ports.notifications.dismiss(uid, visibleNotifications(all)).catch(() => undefined);
      }}
    />
  );
}
