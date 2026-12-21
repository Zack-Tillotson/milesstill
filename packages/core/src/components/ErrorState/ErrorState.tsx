"use client";

import type { ReactNode } from "react";
import { Alert, Box, Button, Stack } from "@mantine/core";
import { icons } from "../../icons";

type Props = {
  title?: string;
  message: ReactNode;
  /** When given, a retry button is shown. */
  onRetry?: () => void;
  retryLabel?: string;
};

export function ErrorState({ title = "Something went wrong", message, onRetry, retryLabel = "Try again" }: Props) {
  return (
    <Alert
      role="alert"
      color="error"
      variant="light"
      title={title}
      icon={<icons.error size={20} weight="duotone" color="currentColor" />}
    >
      <Stack gap="sm" align="flex-start">
        <Box>{message}</Box>
        {onRetry ? (
          <Button size="sm" variant="light" onClick={onRetry}>
            {retryLabel}
          </Button>
        ) : null}
      </Stack>
    </Alert>
  );
}
