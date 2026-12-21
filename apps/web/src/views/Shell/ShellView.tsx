"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, type ReactNode } from "react";
import { AppShell, Avatar, Badge, Box, Burger, Container, Group, Loader, Menu, NavLink, ScrollArea, Stack, Text, UnstyledButton } from "@mantine/core";
import { useDisclosure } from "@mantine/hooks";
import { icons } from "@milestill/core";
import { AccountStatusView } from "@milestill/identity";
import { NotificationsView } from "@milestill/messaging";
import { SignOut, UserCircle } from "@phosphor-icons/react";
import { useAuth } from "../../auth/AuthProvider";
import { activeRouteId, mobileTabsFor, navigationFor, routeForPath, canAccess } from "../../navigation/navigation";
import { NotAvailableView } from "../NotAvailable/NotAvailableView";
import classes from "./ShellView.module.css";

// The demo badge is development only. In a production build the loader never imports it, so its code is not reached.
const NoBadge = () => null;
const DemoBadge = dynamic(
  () => {
    if (process.env.NODE_ENV === "production") return Promise.resolve(NoBadge);
    return import("../../demo/DemoBadge").then((m) => m.DemoBadge);
  },
  { ssr: false },
);

// The signed-in frame for every page under /app/. It does four jobs:
// 1. Sends anyone who is not signed in to the sign-in page, and shows a loader until that is known.
// 2. Shows the account's own state: a pending or suspended account sees only AccountStatusView (with sign out).
// 3. Builds the navigation from the user's roles (the route registry is the only list of pages).
// 4. Stops a page the user's roles do not allow. The page is never rendered, so it cannot leak data.
export function ShellView({ children }: { children: ReactNode }) {
  const { status, user, roles, rolesReady, rolesOverridden, accountStatus, accountStatusReady, demoRole, signOut } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const [opened, { toggle, close }] = useDisclosure(false);

  useEffect(() => {
    if (status === "signed-out") router.replace("/sign-in/");
  }, [status, router]);

  if (status !== "signed-in" || !rolesReady || !accountStatusReady) {
    return (
      <Container size="sm" py={96}>
        <Group justify="center"><Loader /></Group>
      </Container>
    );
  }

  const initial = (user?.displayName ?? "?").charAt(0).toUpperCase();
  const signOutItem = (
    <Menu.Item
      color="red"
      leftSection={<SignOut size={16} weight="duotone" />}
      onClick={() => void signOut().then(() => router.replace("/"))}
    >
      Sign out
    </Menu.Item>
  );

  const header = (
    <Group gap="sm" wrap="nowrap">
      {/* Navigation is only offered to an account that may use the app. */}
      {accountStatus === "pending" || accountStatus === "suspended" ? null : (
        <Burger opened={opened} onClick={toggle} hiddenFrom="sm" size="sm" aria-label="Open navigation" />
      )}
      <Link href="/app/" className={classes.wordmark}>
        <Text fw={300} size="xl" component="span">miles still</Text>
      </Link>
      {demoRole !== null ? <DemoBadge role={demoRole} /> : null}
      {rolesOverridden ? <Badge color="warning" variant="light" size="sm">Dev roles: {roles.join(", ") || "none"}</Badge> : null}
    </Group>
  );

  const account = (
    <Menu position="bottom-end" width={200} shadow="md">
      <Menu.Target>
        <UnstyledButton aria-label="Account menu" className={classes.avatarButton}>
          <Avatar src={user?.photoURL ?? null} alt="" radius="xl" size="sm">{initial}</Avatar>
        </UnstyledButton>
      </Menu.Target>
      <Menu.Dropdown>
        <Menu.Label>{user?.displayName ?? user?.email ?? "Signed in"}</Menu.Label>
        {accountStatus === "pending" || accountStatus === "suspended" ? null : (
          <Menu.Item component={Link} href="/app/account/" leftSection={<UserCircle size={16} weight="duotone" />}>Account</Menu.Item>
        )}
        <Menu.Divider />
        {signOutItem}
      </Menu.Dropdown>
    </Menu>
  );

  // A pending applicant or a suspended user sees the reason, and nothing else of the app.
  if (accountStatus === "pending" || accountStatus === "suspended") {
    return (
      <>
        <a href="#main" className={classes.skipLink}>Skip to content</a>
        <AppShell header={{ height: 56 }} padding="md">
          <AppShell.Header>
            <Group h="100%" px="md" justify="space-between" wrap="nowrap">
              {header}
              {account}
            </Group>
          </AppShell.Header>
          <AppShell.Main id="main">
            <AccountStatusView state={accountStatus} onSignOut={() => void signOut().then(() => router.replace("/"))} />
          </AppShell.Main>
        </AppShell>
      </>
    );
  }

  const groups = navigationFor(roles);
  const tabs = mobileTabsFor(roles);
  const current = routeForPath(pathname);
  const allowed = current ? canAccess(current, roles) : true;
  const activeId = activeRouteId(pathname);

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
          {header}
          <Group gap="sm" wrap="nowrap">
            <NotificationsView
              hrefFor={(notification) => notification.link}
              renderLink={({ href, children }) => <Link href={href} className={classes.notificationLink}>{children}</Link>}
            />
            {account}
          </Group>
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
