"use client";

import Link from "next/link";
import { Anchor, Button, Group, Text } from "@mantine/core";
import { useAuth } from "../../auth/AuthProvider";

// The header on public pages. Signed out: a Log in button. Signed in: an Open app button.
export function SiteHeader() {
  const { status } = useAuth();
  return (
    <Group component="header" justify="space-between" px="md" py="sm" style={{ borderBottom: "1px solid var(--mantine-color-gray-3)" }}>
      <Anchor component={Link} href="/" underline="never" c="dark">
        <Text fw={300} size="xl" component="span">miles still</Text>
      </Anchor>
      {status === "signed-in" ? (
        <Button component={Link} href="/app/">Open app</Button>
      ) : (
        <Button component={Link} href="/sign-in/" variant="outline" disabled={status === "loading"}>
          Log in
        </Button>
      )}
    </Group>
  );
}
