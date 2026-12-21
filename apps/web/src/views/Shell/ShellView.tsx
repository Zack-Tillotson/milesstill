"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, type ReactNode } from "react";
import { AppShell, Avatar, Badge, Box, Burger, Container, Group, Loader, Menu, NavLink, ScrollArea, Stack, Text, UnstyledButton } from "@mantine/core";
import { useDisclosure } from "@mantine/hooks";
import { icons } from "@milestill/core";
import { SignOut, UserCircle } from "@phosphor-icons/react";
import { useAuth } from "../../auth/AuthProvider";
import { activeRouteId, mobileTabsFor, navigationFor, routeForPath, canAccess } from "../../navigation/navigation";
import { NotAvailableView } from "../NotAvailable/NotAvailableView";
import classes from "./ShellView.module.css";

// The signed-in frame for every page under /app/. It does three jobs:
// 1. Sends anyone who is not signed in to the sign-in page, and shows a loader until that is known.
// 2. Builds the navigation from the user's roles (the route registry is the only list of pages).
// 3. Stops a page the user's roles do not allow. The page is never rendered, so it cannot leak data.
export function ShellView({ children }: { children: ReactNode }) {
  const { status, user, roles, rolesReady, rolesOverridden, signOut } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const [opened, { toggle, close }] = useDisclosure(false);

  useEffect(() => {
    if (status === "signed-out") router.replace("/sign-in/");
  }, [status, router]);

  if (status !== "signed-in" || !rolesReady) {
    return (
      <Container size="sm" py={96}>
        <Group justify="center"><Loader /></Group>
      </Container>
    );
  }

  const groups = navigationFor(roles);
  const tabs = mobileTabsFor(roles);
  const current = routeForPath(pathname);
  const allowed = current ? canAccess(current, roles) : true;
  const activeId = activeRouteId(pathname);
  const initial = (user?.displayName ?? "?").charAt(0).toUpperCase();

  return (
    <>
    <a href="#main" className={classes.skipLink}>Skip to content</a>
    <AppShell
      header={{ height: 56 }}
      navbar={{ width: 248, breakpoint: "sm", collapsed: { mobile: !opened } }}
      padding="md"
    >
      <AppShell.Header>
        <Group h="100%" px="md" justify="space-between" wrap="nowrap">
          <Group gap="sm" wrap="nowrap">
            <Burger opened={opened} onClick={toggle} hiddenFrom="sm" size="sm" aria-label="Open navigation" />
            <Link href="/app/" className={classes.wordmark}>
              <Text fw={300} size="xl" component="span">miles still</Text>
            </Link>
            {rolesOverridden ? <Badge color="warning" variant="light" size="sm">Dev roles: {roles.join(", ") || "none"}</Badge> : null}
          </Group>
          <Menu position="bottom-end" width={200} shadow="md">
            <Menu.Target>
              <UnstyledButton aria-label="Account menu" className={classes.avatarButton}>
                <Avatar src={user?.photoURL ?? null} alt="" radius="xl" size="sm" >{initial}</Avatar>
              </UnstyledButton>
            </Menu.Target>
            <Menu.Dropdown>
              <Menu.Label>{user?.displayName ?? user?.email ?? "Signed in"}</Menu.Label>
              <Menu.Item component={Link} href="/app/account/" leftSection={<UserCircle size={16} weight="duotone" />}>Account</Menu.Item>
              <Menu.Divider />
              <Menu.Item
                color="red"
                leftSection={<SignOut size={16} weight="duotone" />}
                onClick={() => void signOut().then(() => router.replace("/"))}
              >
                Sign out
              </Menu.Item>
            </Menu.Dropdown>
          </Menu>
        </Group>
      </AppShell.Header>

      <AppShell.Navbar p="sm">
        <ScrollArea>
          <Stack gap="lg">
            {groups.map((group) => (
              <Stack key={group.section} gap={2}>
                <Text size="xs" tt="uppercase" fw={700} c="dimmed" px="sm" pb={4}>{group.label}</Text>
                {group.items.map((route) => {
                  const Icon = icons[route.icon];
                  return (
                    <NavLink
                      key={route.id}
                      component={Link}
                      href={route.path}
                      label={route.label}
                      active={route.id === activeId}
                      leftSection={<Icon size={20} weight="duotone" />}
                      onClick={close}
                    />
                  );
                })}
              </Stack>
            ))}
          </Stack>
        </ScrollArea>
      </AppShell.Navbar>

      <AppShell.Main id="main" className={tabs.length > 0 ? classes.mainWithTabs : undefined}>
        {allowed ? children : <NotAvailableView />}
      </AppShell.Main>

      {tabs.length > 0 ? (
        <Box component="nav" aria-label="Main" hiddenFrom="sm" className={classes.tabBar}>
          {tabs.map((route) => {
            const Icon = icons[route.icon];
            const active = route.id === activeId;
            return (
              <Link key={route.id} href={route.path} className={classes.tab} aria-current={active ? "page" : undefined} data-active={active || undefined}>
                <Icon size={22} weight="duotone" />
                <span>{route.label}</span>
              </Link>
            );
          })}
        </Box>
      ) : null}
    </AppShell>
    </>
  );
}
