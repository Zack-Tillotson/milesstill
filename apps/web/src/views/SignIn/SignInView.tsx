"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { Alert, Button, Container, Stack, Text, Title } from "@mantine/core";
import { GoogleLogo, WarningCircle } from "@phosphor-icons/react";
import { SiteHeader } from "../Shared/SiteHeader";
import { useAuth } from "../../auth/AuthProvider";

// The sign-in page. Google is the only method (ADR-005). A signed-in user is sent on to the app.
export function SignInView() {
  const { status, signIn, error } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (status === "signed-in") router.replace("/app/");
  }, [status, router]);

  return (
    <>
      <SiteHeader />
      <Container size="xs" py={64}>
        <Stack gap="lg">
          <Title order={1} fw={700}>Log in</Title>
          <Text c="dimmed">Sign in with the Google account your coach invited, or the one you want to use.</Text>
          {error ? (
            <Alert color="error" title="Couldn't sign you in" icon={<WarningCircle size={20} />}>
              {error}
            </Alert>
          ) : null}
          <Button
            size="lg"
            variant="default"
            leftSection={<GoogleLogo size={20} weight="duotone" />}
            loading={status === "loading"}
            onClick={() => void signIn()}
            fullWidth
          >
            Continue with Google
          </Button>
        </Stack>
      </Container>
    </>
  );
}
