"use client";

import { useEffect, useRef, useState } from "react";
import { Box, Stack, Text } from "@mantine/core";
import { useSession } from "@milesstill/identity";
import { EmptyState, ErrorState, LoadingState, PageHeader } from "@milesstill/core";
import { dateKeyOf } from "@milesstill/shared";
import { useMessagingPorts } from "../../MessagingProvider";
import { useLive, useLoad } from "../../hooks/useLive";
import { MessageComposer } from "../../components/MessageComposer/MessageComposer";
import { dayHeading, groupMessagesByDay } from "../../model/days";
import { isOwnMessage, MESSAGE_LIMIT } from "../../model/conversation";
import { checkMessageText, type TextCheck } from "../../model/text";
import { MESSAGE_MAX_LENGTH, type Message } from "../../model/records";
import { MessageBubble } from "./components/MessageBubble";

type Props = {
  /** The athlete whose conversation this is. Defaults to the signed-in user (the athlete's own view). */
  athleteId?: string;
  viewerRole: "athlete" | "coach";
  /** The other person's name, shown in the heading and above their messages. */
  otherPartyName?: string;
};

// The conversation between an athlete and their coach, shown to either side (FR-007, FR-008).
export function ConversationView({ athleteId: athleteIdProp, viewerRole, otherPartyName }: Props) {
  const session = useSession();
  const athleteId = athleteIdProp ?? session.uid;
  const ports = useMessagingPorts();
  const coach = useLoad(() => ports.conversations.getCoachId(athleteId), [ports, athleteId]);

  const other = otherPartyName ?? (viewerRole === "athlete" ? "your coach" : "the athlete");
  const heading = viewerRole === "athlete" ? "Messages" : `Messages with ${other}`;

  if (coach.status === "loading") {
    return (
      <Stack gap="md">
        <PageHeader title={heading} />
        <LoadingState label="Loading conversation" />
      </Stack>
    );
  }
  if (coach.status === "error") {
    return (
      <Stack gap="md">
        <PageHeader title={heading} />
        <ErrorState message="The conversation could not be loaded." onRetry={coach.retry} />
      </Stack>
    );
  }
  if (coach.value === null) {
    return (
      <Stack gap="md">
        <PageHeader title={heading} />
        <EmptyState
          title="No coach yet"
          description={
            viewerRole === "athlete"
              ? "Messaging starts when a coach invites you. Once you accept an invitation, you can message your coach here."
              : "Messaging starts when this athlete accepts your invitation."
          }
        />
      </Stack>
    );
  }

  return <Thread athleteId={athleteId} viewerRole={viewerRole} other={other} heading={heading} />;
}

type ThreadProps = {
  athleteId: string;
  viewerRole: "athlete" | "coach";
  other: string;
  heading: string;
};

function Thread({ athleteId, viewerRole, other, heading }: ThreadProps) {
  const { uid } = useSession();
  const ports = useMessagingPorts();
  const messages = useLive<Message[]>(
    (onValue, onError) => ports.conversations.subscribeMessages(athleteId, MESSAGE_LIMIT, onValue, onError),
    [ports, athleteId],
  );

  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState<string | null>(null);
  const logRef = useRef<HTMLDivElement>(null);
  const count = messages.status === "ready" ? messages.value.length : 0;

  // Keep the newest message in view. Scrolls the log, not the page.
  useEffect(() => {
    const log = logRef.current;
    if (log) log.scrollTop = log.scrollHeight;
  }, [count]);

  async function send() {
    const checked: TextCheck = checkMessageText(draft, MESSAGE_MAX_LENGTH);
    if (!checked.ok) {
      setSendError(checked.reason === "empty" ? "Write a message first." : "That message is too long to send.");
      return;
    }
    setSending(true);
    setSendError(null);
    try {
      await ports.conversations.send({ athleteId, text: checked.text });
      setDraft("");
    } catch {
      setSendError("Your message was not sent. Check your connection, then send it again.");
    } finally {
      setSending(false);
    }
  }

  const today = dateKeyOf(new Date());

  return (
    <Stack gap="md">
      <PageHeader title={heading} />

      {messages.status === "loading" ? <LoadingState label="Loading messages" /> : null}
      {messages.status === "error" ? (
        <ErrorState message="The messages could not be loaded." onRetry={messages.retry} />
      ) : null}
      {messages.status === "ready" && messages.value.length === 0 ? (
        <EmptyState
          title="No messages yet"
          description={viewerRole === "athlete" ? "Say hello to your coach." : `Messages with ${other} will appear here.`}
        />
      ) : null}
      {messages.status === "ready" && messages.value.length > 0 ? (
        <Box
          ref={logRef}
          role="log"
          aria-label={`Messages with ${other}`}
          aria-live="polite"
          tabIndex={0}
          style={{ maxHeight: "min(60vh, 560px)", overflowY: "auto", paddingInline: 4 }}
        >
          <Stack gap="lg">
            {groupMessagesByDay(messages.value).map((day) => {
              const heading = dayHeading(day.key, today);
              return (
                <Stack key={day.key} gap="sm" role="group" aria-label={heading}>
                  <Text component="div" size="xs" c="dimmed" ta="center" fw={600}>
                    <time dateTime={day.key}>{heading}</time>
                  </Text>
                  {day.messages.map((message) => {
                    const own = isOwnMessage(message, uid);
                    return <MessageBubble key={message.id} message={message} own={own} authorName={other} />;
                  })}
                </Stack>
              );
            })}
          </Stack>
        </Box>
      ) : null}

      {sendError ? (
        <ErrorState title="Message not sent" message={sendError} onRetry={send} retryLabel="Send again" />
      ) : null}

      <MessageComposer
        label="Message"
        placeholder={viewerRole === "athlete" ? "Write to your coach" : `Write to ${other}`}
        value={draft}
        onChange={setDraft}
        onSend={send}
        maxLength={MESSAGE_MAX_LENGTH}
        sending={sending}
      />
    </Stack>
  );
}
