"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { Button, Container, Group, Loader, Stack, Text, Title } from "@mantine/core";
import { useAuth } from "../../auth/AuthProvider";

// The signed-in app. Anyone who is not signed in is sent to the sign-in page.
export function AppView() {
  const { status, user, signOut } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (status === "signed-out") router.replace("/sign-in/");
  }, [status, router]);

  if (status !== "signed-in" || !user) {
    return (
      <Container size="sm" py={96}>
        <Group justify="center"><Loader /></Group>
      </Container>
    );
  }

  return (
    <Container size="sm" py="xl">
      <Stack gap="lg">
        <Group justify="space-between">
          <Title order={2} fw={700}>Hello, {user.displayName ?? "there"}</Title>
          <Button variant="subtle" onClick={() => void signOut().then(() => router.replace("/"))}>Sign out</Button>
        </Group>
        <Text c="dimmed">Your week will appear here.</Text>
      </Stack>
    </Container>
  );
}
