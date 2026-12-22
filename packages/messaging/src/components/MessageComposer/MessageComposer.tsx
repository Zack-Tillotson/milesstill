"use client";

import { useId, type KeyboardEvent, type ReactNode } from "react";
import { Button, Group, Stack, Text, Textarea } from "@mantine/core";
import { Num } from "@milesstill/core";
import { charactersLeft, normaliseText } from "../../model/text";

type Props = {
  /** The field's accessible name. */
  label: string;
  value: string;
  onChange: (value: string) => void;
  /** Runs to send. Enter sends on a keyboard; Shift+Enter starts a new line. */
  onSend: () => void;
  /** The limit, counted on the trimmed text. */
  maxLength: number;
  /** True while a send is in flight. The field and the button are disabled. */
  sending?: boolean;
  placeholder?: string;
  sendLabel?: string;
  sendingLabel?: string;
  /** Shown between the field and the Send button: the photos picker, for a comment. */
  attachments?: ReactNode;
  /** True when something other than text will be sent (a photo), so an empty field can still send. */
  hasAttachment?: boolean;
};

function isTouchOnly(): boolean {
  try {
    return typeof window !== "undefined" && typeof window.matchMedia === "function" && window.matchMedia("(pointer: coarse)").matches;
  } catch {
    return false;
  }
}

// A multiline composer with a length counter. On a phone Enter starts a new line and the Send button sends, because
// a phone keyboard has no Shift key to change the meaning; on a keyboard Enter sends.
export function MessageComposer({
  label,
  value,
  onChange,
  onSend,
  maxLength,
  sending = false,
  placeholder,
  sendLabel = "Send",
  sendingLabel = "Sending",
  attachments,
  hasAttachment = false,
}: Props) {
  const counterId = useId();
  const left = charactersLeft(value, maxLength);
  const over = left < 0;
  const empty = normaliseText(value).length === 0;
  const canSend = !sending && (!empty || hasAttachment) && !over;

  function onKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key !== "Enter" || event.shiftKey || event.nativeEvent.isComposing) return;
    if (isTouchOnly()) return;
    event.preventDefault();
    if (canSend) onSend();
  }

  return (
    <Stack gap="xs">
      <Textarea
        label={label}
        placeholder={placeholder}
        value={value}
        onChange={(event) => onChange(event.currentTarget.value)}
        onKeyDown={onKeyDown}
        autosize
        minRows={2}
        maxRows={6}
        disabled={sending}
        aria-describedby={counterId}
        aria-invalid={over || undefined}
        styles={{ input: { fontSize: 16 } }}
      />
      {attachments}
      <Group justify="space-between" align="center" wrap="nowrap" gap="sm">
        <Text id={counterId} size="sm" c={over ? "error" : "dimmed"}>
          {over ? (
            <>
              Over the limit by <Num>{-left}</Num>
            </>
          ) : (
            <>
              <Num>{left}</Num> characters left
            </>
          )}
        </Text>
        <Button onClick={onSend} disabled={!canSend} loading={sending} loaderProps={{ type: "dots" }}>
          {sending ? sendingLabel : sendLabel}
        </Button>
      </Group>
    </Stack>
  );
}
