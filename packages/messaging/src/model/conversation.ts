// Building the records a message writes. Pure: the adapter does the write (HLD 10.5, D-076).
import type { ConversationMeta, Message } from "./records";

/** How many of the newest messages a conversation subscribes to. Older ones are not loaded in the MVP. */
export const MESSAGE_LIMIT = 200;

/** The message record for a checked text. */
export function messageRecord(args: { id: string; senderId: string; text: string; sentAt: number }): Message {
  return { id: args.id, senderId: args.senderId, text: args.text, sentAt: args.sentAt };
}

/** The conversation meta after a message: the same multi-path write carries both. */
export function metaAfterMessage(
  conversation: { athleteId: string; coachId: string },
  senderId: string,
  sentAt: number,
): ConversationMeta {
  return {
    athleteId: conversation.athleteId,
    coachId: conversation.coachId,
    lastMessageAt: sentAt,
    lastMessageBy: senderId,
  };
}

/** Is this message the viewer's own? Own messages are shown differently, by more than colour. */
export function isOwnMessage(message: Pick<Message, "senderId">, uid: string): boolean {
  return message.senderId === uid;
}
