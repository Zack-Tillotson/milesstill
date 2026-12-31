"use client";

import { Badge, Menu, UnstyledButton } from "@mantine/core";
import type { DemoRole } from "./accounts";

// Shown in the shell header while demo mode is on (development only). The menu leaves demo mode. The item is a plain
// link, not a router link, so the page loads again and the demo is read from the URL.
export function DemoBadge({ role }: { role: DemoRole }) {
  return (
    <Menu position="bottom-start" width={220} shadow="md">
      <Menu.Target>
        <UnstyledButton aria-label={`Demo mode: ${role}. Open the demo menu`}>
          <Badge color="warning" variant="light" size="sm">Demo: {role}</Badge>
        </UnstyledButton>
      </Menu.Target>
      <Menu.Dropdown>
        <Menu.Item component="a" href="/?demo=off">Turn demo off</Menu.Item>
      </Menu.Dropdown>
    </Menu>
  );
}
