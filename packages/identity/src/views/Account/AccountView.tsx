"use client";

import { useState } from "react";
import { Box, Button, Group, Paper, Radio, Stack, Text } from "@mantine/core";
import { DISTANCE_UNITS, EmptyState, ErrorState, LoadingState, PageHeader, icons, isDistanceUnit, unitLabel } from "@milesstill/core";
import { useLoad } from "../../hooks/useLoad";
import { useIdentityPorts } from "../../IdentityProvider";
import { useSession } from "../../session";
import { useUnits } from "../../UnitsProvider";
import { AgentAccessPanel } from "./components/AgentAccessPanel";

export type AccountViewProps = {
  onSignOut: () => void;
};

// The owner's own account: name, email, distances and agent keys, with sign out.
export function AccountView({ onSignOut }: AccountViewProps) {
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

  return (
    <Stack gap="lg">
      <PageHeader title="Account" description="Your name, email, distances and agent keys." />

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

      <AgentAccessPanel />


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
