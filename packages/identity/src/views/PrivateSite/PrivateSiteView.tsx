"use client";

import { Button, Container, Stack, Text, Title } from "@mantine/core";
import { icons } from "@milesstill/core";

export type PrivateSiteViewProps = {
  onSignOut: () => void;
};

// Shown in place of the app to any signed-in account that is not the owner. The site serves one person, so there is
// nothing for anyone else to do here.
export function PrivateSiteView({ onSignOut }: PrivateSiteViewProps) {
  return (
    <Container size="xs" py={64}>
      <Stack gap="lg">
        <Stack gap="xs">
          <icons.key size={32} weight="duotone" aria-hidden="true" />
          <Title order={1} size="h2">
            This is a private training site
          </Title>
        </Stack>
        <Text c="dimmed">Miles Still serves one runner and the people who follow their race. This account has no place in it.</Text>
        <Button variant="default" leftSection={<icons.signOut size={18} weight="duotone" />} onClick={onSignOut} style={{ alignSelf: "flex-start" }}>
          Sign out
        </Button>
      </Stack>
    </Container>
  );
}
