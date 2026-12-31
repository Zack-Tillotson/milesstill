// The data the messaging views need. packages/firebase implements these with the database; memory/ implements them in
// memory for tests and Storybook. Writes are direct database writes under the rules, so there are no callables.
import type { AppNotification } from "./model/records";

export type Unsubscribe = () => void;

export type NotificationPort = {
  /** The user's notifications, updated live. Created by functions; this port only reads and marks them read (OQ-07). */
  subscribe(
    uid: string,
    onNotifications: (notifications: AppNotification[]) => void,
    onError?: (error: Error) => void,
  ): Unsubscribe;
  /** Sets readAt on one notification. */
  markRead(uid: string, notificationId: string): Promise<void>;
  /**
   * Takes notifications off the bell. Each one gets dismissedAt, and readAt too if it was unread, so the badge clears.
   * Pass the notifications as the bell has them, so the port knows which are unread.
   */
  dismiss(uid: string, notifications: readonly Pick<AppNotification, "id" | "readAt">[]): Promise<void>;
};

export type MessagingPorts = {
  notifications: NotificationPort;
};
