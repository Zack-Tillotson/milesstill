// The data the messaging views need. packages/firebase implements these with the database; memory/ implements them in
// memory for tests and Storybook. Writes are direct database writes under the rules (D-076), so there are no callables.
// The signed-in user is the sender or author: the implementation knows who they are (the adapter's uid, or the memory
// seed's currentUserId), so a view cannot send as someone else.
import type { Attachment } from "@milesstill/media/model";
import type { AppNotification, LogComment, Message } from "./model/records";

export type Unsubscribe = () => void;

export type ConversationPort = {
  /** The athlete's coach, or null when the athlete has none yet. */
  getCoachId(athleteId: string): Promise<string | null>;
  /** The newest `limit` messages, oldest first, updated live. */
  subscribeMessages(
    athleteId: string,
    limit: number,
    onMessages: (messages: Message[]) => void,
    onError?: (error: Error) => void,
  ): Unsubscribe;
  /** Sends a message from the signed-in user. Writes the message and the conversation meta in one update. */
  send(input: { athleteId: string; text: string }): Promise<Message>;
};

export type CommentPort = {
  /** The comments on one run log, oldest first, updated live. */
  subscribe(
    athleteId: string,
    logId: string,
    onComments: (comments: LogComment[]) => void,
    onError?: (error: Error) => void,
  ): Unsubscribe;
  /** Adds a comment as the signed-in user. It needs text, a photo, or both. */
  add(input: { athleteId: string; logId: string; text: string; authorDisplayName: string; attachments?: readonly Attachment[] }): Promise<LogComment>;
};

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
  conversations: ConversationPort;
  comments: CommentPort;
  notifications: NotificationPort;
};
