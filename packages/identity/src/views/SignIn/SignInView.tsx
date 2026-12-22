"use client";

import { useEffect } from "react";
import { Alert, Button, Container, Stack, Text, Title } from "@mantine/core";
import { icons } from "@milesstill/core";

export type SignInStatus = "loading" | "signed-out" | "signed-in";

export type SignInViewProps = {
  status: SignInStatus;
  /** A message for the person when the last sign-in failed, or null. */
  error: string | null;
  onSignIn: () => void;
  /** Called once the person is signed in. The app sends them on to /app/. */
  onSignedIn: () => void;
};

// The sign-in screen. Google is the only method (ADR-005). The app's header sits above this view.
export function SignInView({ status, error, onSignIn, onSignedIn }: SignInViewProps) {
  useEffect(() => {
    if (status === "signed-in") onSignedIn();
  }, [status, onSignedIn]);

  return (
    <Container size="xs" py={64}>
      <Stack gap="lg">
        <Title order={1} fw={700}>Log in</Title>
        <Text c="dimmed">Sign in with the Google account your coach invited, or the one you want to use.</Text>
        {error ? (
          <Alert color="error" title="Couldn't sign you in" icon={<icons.error size={20} weight="duotone" color="currentColor" />}>
            {error}
          </Alert>
        ) : null}
        <Button
          size="lg"
          variant="default"
          leftSection={<icons.googleSignIn size={20} weight="duotone" />}
          loading={status === "loading"}
          onClick={onSignIn}
          fullWidth
        >
          Continue with Google
        </Button>
      </Stack>
    </Container>
  );
}
