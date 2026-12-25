"use client";

import { useState } from "react";
import { Button, Group, Stack, Text } from "@mantine/core";
import { ConfirmButton } from "@milesstill/core";

type Props = {
  /** The button that opens the review, such as "Remove from Alex". */
  openLabel: string;
  /** What will happen, shown before anything changes. */
  title: string;
  body: string;
  /** The label on the button after the first press. */
  confirmLabel: string;
  onConfirm: () => void;
  loading?: boolean;
  disabled?: boolean;
};

// A destructive action on a plan row. It opens to show what will happen, then asks for a second press. Nothing changes until
// that press, and "Keep it" closes the review without a change.
export function ReviewedAction({ openLabel, title, body, confirmLabel, onConfirm, loading, disabled }: Props) {
  const [open, setOpen] = useState(false);

  if (!open) {
    return (
      <Button variant="subtle" color="red" size="xs" onClick={() => setOpen(true)} disabled={disabled}>
        {openLabel}
      </Button>
    );
  }
  return (
    <Stack gap={4}>
      <Text size="sm" fw={600}>
        {title}
      </Text>
      <Text size="sm">{body}</Text>
      <Group gap="xs">
        <ConfirmButton label="Confirm" confirmLabel={confirmLabel} onConfirm={onConfirm} loading={loading} disabled={disabled} />
        <Button variant="default" size="xs" onClick={() => setOpen(false)} disabled={loading}>
          Keep it
        </Button>
      </Group>
    </Stack>
  );
}
