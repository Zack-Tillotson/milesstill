"use client";

import { Badge, Menu, UnstyledButton } from "@mantine/core";
import { DEMO_HOME, DEMO_ROLES, type DemoRole } from "./accounts";

const LABELS: Record<DemoRole, string> = {
  athlete: "Athlete (Alex Chen)",
  coach: "Coach (Sam Rivera)",
  admin: "Admin (Sam Rivera)",
};

// Shown in the shell header while demo mode is on (development only). A menu switches role. Each item is a plain
// link, not a router link, so the page loads again and the new role is read from the URL.
export function DemoBadge({ role }: { role: DemoRole }) {
  return (
    <Menu position="bottom-start" width={220} shadow="md">
      <Menu.Target>
        <UnstyledButton aria-label={`Demo mode: ${role}. Switch demo role`}>
          <Badge color="warning" variant="light" size="sm">Demo: {role}</Badge>
        </UnstyledButton>
      </Menu.Target>
      <Menu.Dropdown>
        <Menu.Label>Switch demo role</Menu.Label>
        {DEMO_ROLES.map((item) => (
          <Menu.Item
            key={item}
            component="a"
            href={`${DEMO_HOME[item]}?demo=${item}`}
            aria-current={item === role ? "true" : undefined}
            fw={item === role ? 700 : undefined}
          >
            {LABELS[item]}
          </Menu.Item>
        ))}
        <Menu.Divider />
        <Menu.Item component="a" href="/?demo=off">Turn demo off</Menu.Item>
      </Menu.Dropdown>
    </Menu>
  );
}
