"use client";

import { Button, Container, Stack, Text, Title } from "@mantine/core";
import { icons } from "@milesstill/core";

export type AccountStatusViewProps = {
  /** Why the app is closed to this account: an application still waiting, or a suspension. */
  state: "pending" | "suspended";
  onSignOut: () => void;
};

// Shown in place of the app for a pending applicant or a suspended user. The shell chooses when.
export function AccountStatusView({ state, onSignOut }: AccountStatusViewProps) {
  const pending = state === "pending";
  return (
    <Container size="xs" py={64}>
      <Stack gap="lg">
        <Stack gap="xs">
          {pending ? (
            <icons.warning size={32} weight="duotone" color="var(--mantine-color-warning-text)" aria-hidden="true" />
          ) : (
            <icons.error size={32} weight="duotone" color="var(--mantine-color-error-text)" aria-hidden="true" />
          )}
          <Title order={1} size="h2">
            {pending ? "Your coach application is waiting for an admin" : "Your account is suspended"}
          </Title>
        </Stack>
        <Text c="dimmed">
          {pending
            ? "An admin will review your application. You will see the app once it has been decided."
            : "You cannot use Miles Still while this account is suspended. Contact the owner of Miles Still to ask about it."}
        </Text>
        <Button
          variant="default"
          leftSection={<icons.signOut size={18} weight="duotone" />}
          onClick={onSignOut}
          style={{ alignSelf: "flex-start" }}
        >
          Sign out
        </Button>
      </Stack>
    </Container>
  );
}
