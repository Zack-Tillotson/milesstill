"use client";

import { Box, Stack, Text } from "@mantine/core";
import type { Message } from "../../../model/records";
import { clockTime, isoTime } from "../../../model/days";

type Props = {
  message: Message;
  /** True for the signed-in user's own message. */
  own: boolean;
  /** The other person's name, shown above their messages. */
  authorName: string;
};

// Own messages sit on the right, with a "You" label and the filled colour. Others sit on the left, on a plain surface.
// The label and alignment carry the difference, so the colour is not the only signal.
export function MessageBubble({ message, own, authorName }: Props) {
  return (
    <Stack gap={2} align={own ? "flex-end" : "flex-start"}>
      <Text size="xs" c="dimmed">
        {own ? "You" : authorName}, <time dateTime={isoTime(message.sentAt)}>{clockTime(message.sentAt)}</time>
      </Text>
      <Box
        maw="85%"
        px="sm"
        py={8}
        style={{ borderRadius: 12, whiteSpace: "pre-wrap", overflowWrap: "anywhere" }}
        bg={own ? "var(--mantine-color-interactive-filled)" : "var(--mantine-color-default-hover)"}
        c={own ? "var(--mantine-color-interactive-on-filled)" : undefined}
      >
        <Text component="p" size="md" m={0} style={{ whiteSpace: "pre-wrap" }}>
          {message.text}
        </Text>
      </Box>
    </Stack>
  );
}
