// Public API of @milesstill/messaging. See README.md for what this package owns.
export { MessagingProvider, useMessagingPorts } from "./MessagingProvider";
export type { CommentPort, ConversationPort, MessagingPorts, NotificationPort, Unsubscribe } from "./ports";
export { createMemoryMessagingPorts } from "./memory/createMemoryMessagingPorts";
export { demoMessaging, buildDemoMessaging, demoIds, demoNames, type DemoLog, type MessagingSeed, type MemoryBehaviour } from "./memory/demo";
export { ConversationView } from "./views/Conversation/ConversationView";
export { CommentThreadView } from "./views/CommentThread/CommentThreadView";
export { NotificationsView } from "./views/Notifications/NotificationsView";
export { MessageComposer } from "./components/MessageComposer/MessageComposer";
export {
  COMMENT_MAX_LENGTH,
  MESSAGE_MAX_LENGTH,
  NOTIFICATION_KINDS,
  isConversationParticipant,
  isNotificationKind,
  isDismissed,
  isUnread,
  isValidCommentText,
  isValidMessageText,
  type AppNotification,
  type ConversationMeta,
  type LogComment,
  type Message,
  type NotificationKind,
} from "./model/records";
export { countUnread, bellItems, sortNewestFirst, visibleNotifications, BELL_LIST_LIMIT } from "./model/notifications";
export { groupMessagesByDay, dayHeading, dayKeyOf, clockTime, stampText, type MessageDay } from "./model/days";
export { checkMessageText, checkCommentText, checkComment, checkText, charactersLeft, type TextCheck } from "./model/text";
export { messageRecord, metaAfterMessage, isOwnMessage, MESSAGE_LIMIT } from "./model/conversation";
