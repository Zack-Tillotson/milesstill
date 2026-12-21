"use client";

import { useState, type FormEvent } from "react";
import { Button, Stack, Text, TextInput } from "@mantine/core";

type Props = {
  /** True while the connect call is running. The form is disabled. */
  busy: boolean;
  /** Called with the key. The form clears its own field first, so the key is held only for this call. */
  onConnect: (apiKey: string) => void;
  submitLabel?: string;
};

// The key is typed into a password field, cleared on submit, and never shown again. Browsers are asked not to
// remember or suggest it.
export function ConnectForm({ busy, onConnect, submitLabel = "Connect Garmin" }: Props) {
  const [value, setValue] = useState("");
  const trimmed = value.trim();

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (trimmed.length === 0 || busy) return;
    const apiKey = trimmed;
    setValue("");
    onConnect(apiKey);
  }

  return (
    <form onSubmit={submit} aria-label="Connect Garmin" noValidate>
      <Stack gap="sm">
        <TextInput
          type="password"
          label="Personal API key"
          description="Paste the key from Garmin Connect. Miles Still does not show it again after you connect."
          value={value}
          onChange={(event) => setValue(event.currentTarget.value)}
          autoComplete="off"
          autoCorrect="off"
          autoCapitalize="none"
          spellCheck={false}
          disabled={busy}
          required
        />
        <Text size="sm" c="dimmed">
          Miles Still encrypts the key. It uses the key only to get a short-lived access token, which lasts up to 24 hours.
        </Text>
        <Button type="submit" loading={busy} disabled={busy || trimmed.length === 0} w="fit-content">
          {submitLabel}
        </Button>
      </Stack>
    </form>
  );
}
