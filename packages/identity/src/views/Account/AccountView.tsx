"use client";

import { useState } from "react";
import { Anchor, Badge, Box, Button, Group, Paper, Radio, Stack, Text } from "@mantine/core";
import { DISTANCE_UNITS, EmptyState, ErrorState, LoadingState, PageHeader, StatusBadge, icons, isDistanceUnit, unitLabel } from "@milesstill/core";
import { useLoad } from "../../hooks/useLoad";
import { useIdentityPorts } from "../../IdentityProvider";
import { roleLabel, userStatusLabel, userStatusTone } from "../../model/labels";
import { useSession } from "../../session";
import { useUnits } from "../../UnitsProvider";
import { AgentAccessPanel } from "./components/AgentAccessPanel";

export type AccountViewProps = {
  onSignOut: () => void;
  /** Where the "Become a coach" link goes. The app passes /app/apply/. */
  applyHref: string;
};

// The signed-in user's own account: name, email, roles and status, with sign out.
export function AccountView({ onSignOut, applyHref }: AccountViewProps) {
  const { uid } = useSession();
  const ports = useIdentityPorts();
  const account = useLoad(() => ports.profiles.get(uid), [ports, uid]);
  const { units, ready, setUnits } = useUnits();
  const [unitsError, setUnitsError] = useState(false);

  if (account.loading) return <LoadingState label="Loading your account" />;
  if (account.error) {
    return <ErrorState message="Your account could not be loaded." onRetry={account.reload} />;
  }
  if (!account.data) {
    return (
      <EmptyState
        title="Your account is not set up yet"
        description="Your profile is created the first time you sign in. Try again in a moment."
      />
    );
  }

  const user = account.data;
  const isCoach = user.roles.includes("coach");

  return (
    <Stack gap="lg">
      <PageHeader title="Account" description="Your name, email, roles and account status." />

      <Paper withBorder p="lg" radius="md">
        <Box
          component="dl"
          m={0}
          style={{ display: "grid", gridTemplateColumns: "minmax(88px, max-content) 1fr", columnGap: 16, rowGap: 12 }}
        >
          <Text component="dt" c="dimmed">Name</Text>
          <Text component="dd" m={0}>{user.displayName || "No name set"}</Text>

          <Text component="dt" c="dimmed">Email</Text>
          <Text component="dd" m={0} style={{ overflowWrap: "anywhere" }}>{user.email || "No email set"}</Text>

          <Text component="dt" c="dimmed">Roles</Text>
          <Box component="dd" m={0}>
            {user.roles.length > 0 ? (
              <Group gap="xs">
                {user.roles.map((role) => (
                  <Badge key={role} variant="light">{roleLabel(role)}</Badge>
                ))}
              </Group>
            ) : (
              <Text>No roles yet</Text>
            )}
          </Box>

          <Text component="dt" c="dimmed">Status</Text>
          <Box component="dd" m={0}>
            <StatusBadge status={userStatusTone(user.status)}>{userStatusLabel(user.status)}</StatusBadge>
          </Box>
        </Box>
      </Paper>

      <Paper withBorder p="lg" radius="md">
        <Radio.Group
          label="Distances"
          description="Runs, plans and races show in this unit. A race can use its own, and you can switch a single workout without changing this."
          value={units}
          onChange={(value) => {
            if (!setUnits || !isDistanceUnit(value)) return;
            setUnitsError(false);
            setUnits(value).catch(() => setUnitsError(true));
          }}
          error={unitsError ? "Your choice could not be saved. Try again." : undefined}
        >
          <Group mt="sm" gap="lg">
            {DISTANCE_UNITS.map((unit) => (
              <Radio key={unit} value={unit} label={unitLabel(unit)} disabled={!ready || !setUnits} />
            ))}
          </Group>
        </Radio.Group>
      </Paper>

      <AgentAccessPanel roles={user.roles} />

      {isCoach ? null : (
        <Text>
          Want to coach athletes?{" "}
          <Anchor href={applyHref}>Become a coach</Anchor>. An admin reviews every application.
        </Text>
      )}

      <Group>
        <Button
          variant="default"
          leftSection={<icons.signOut size={18} weight="duotone" />}
          onClick={onSignOut}
        >
          Sign out
        </Button>
      </Group>
    </Stack>
  );
}
