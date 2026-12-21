"use client";

import Link from "next/link";
import { Button, Container, Stack, Text, Title } from "@mantine/core";
import { useAuth } from "../../auth/AuthProvider";
import { accessibleRoutes } from "../../navigation/navigation";

// Shown in place of a page the user's roles do not allow. The page itself is never rendered.
export function NotAvailableView() {
  const { roles } = useAuth();
  const open = accessibleRoutes(roles).filter((route) => route.nav);
  return (
    <Container size="sm" py="xl">
      <Stack gap="md" align="flex-start">
        <Title order={2} fw={700}>This page isn't available to your account</Title>
        <Text c="dimmed">It belongs to a role your account doesn't hold. If you think it should, ask your coach or an admin.</Text>
        {open.length > 0 ? (
          <Stack gap="xs">
            {open.map((route) => (
              <Button key={route.id} component={Link} href={route.path} variant="light" justify="flex-start">{route.label}</Button>
            ))}
          </Stack>
        ) : null}
      </Stack>
    </Container>
  );
}
