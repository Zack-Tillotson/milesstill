"use client";

import { useId, useState } from "react";
import { Button, Group, Paper, Stack, Switch, Text, Title } from "@mantine/core";
import { ConfirmButton, ErrorState, StatusBadge } from "@milesstill/core";
import { roleLabel, userStatusLabel, userStatusTone } from "../../../model/labels";
import { canSetUserStatus } from "../../../model/records";
import { toggleRole, wouldLeaveNoActiveAdmin } from "../../../model/users";
import type { UserSummary } from "../../../ports";
import { ROLES, type Role } from "../../../roles";

type Props = {
  user: UserSummary;
  /** Everyone, so the last-admin rule can see who else is an active admin. */
  everyone: readonly UserSummary[];
  onSetRoles: (roles: Role[]) => Promise<void>;
  onSetStatus: (status: "active" | "suspended") => Promise<void>;
};

// One user in the admin list: roles to switch on and off, and suspend or reinstate.
export function UserCard({ user, everyone, onSetRoles, onSetStatus }: Props) {
  const titleId = useId();
  const [busy, setBusy] = useState<"roles" | "status" | null>(null);
  const [failed, setFailed] = useState(false);

  async function run(kind: "roles" | "status", action: () => Promise<void>) {
    setBusy(kind);
    setFailed(false);
    try {
      await action();
    } catch {
      setFailed(true);
    } finally {
      setBusy(null);
    }
  }

  const blockedStatus = wouldLeaveNoActiveAdmin(everyone, user.uid, { status: "suspended" });
  const canSuspend = canSetUserStatus(user.status, "suspended") && !blockedStatus;
  const canReinstate = canSetUserStatus(user.status, "active");

  return (
    <Paper component="section" withBorder p="lg" radius="md" aria-labelledby={titleId}>
      <Stack gap="md">
        <Group justify="space-between" align="flex-start" wrap="wrap" gap="xs">
          <Stack gap={2} style={{ minWidth: 0 }}>
            <Title order={2} size="h4" id={titleId}>{user.displayName || user.email || user.uid}</Title>
            <Text size="sm" c="dimmed" style={{ overflowWrap: "anywhere" }}>{user.email}</Text>
          </Stack>
          <StatusBadge status={userStatusTone(user.status)}>{userStatusLabel(user.status)}</StatusBadge>
        </Group>

        <Stack gap="xs">
          <Text size="sm" fw={600}>Roles</Text>
          <Group gap="lg" wrap="wrap">
            {ROLES.map((role) => {
              const on = user.roles.includes(role);
              const next = toggleRole(user.roles, role, !on);
              const blocked = wouldLeaveNoActiveAdmin(everyone, user.uid, { roles: next });
              return (
                <Switch
                  key={role}
                  label={roleLabel(role)}
                  checked={on}
                  disabled={busy !== null || blocked}
                  description={blocked ? "The last active admin cannot give up this role." : undefined}
                  onChange={() => void run("roles", () => onSetRoles(next))}
                />
              );
            })}
          </Group>
        </Stack>

        <Stack gap="xs">
          <Text size="sm" fw={600}>Account</Text>
          {user.status === "pending" ? (
            <Text size="sm" c="dimmed">Waiting for a decision on a coach application.</Text>
          ) : (
            <Group gap="sm" wrap="wrap">
              {user.status === "active" && canSuspend ? (
                <ConfirmButton
                  label="Suspend"
                  confirmLabel="Confirm suspend"
                  variant="outline"
                  loading={busy === "status"}
                  disabled={busy !== null}
                  onConfirm={() => void run("status", () => onSetStatus("suspended"))}
                />
              ) : null}
              {user.status === "suspended" && canReinstate ? (
                <Button
                  variant="light"
                  loading={busy === "status"}
                  disabled={busy !== null}
                  onClick={() => void run("status", () => onSetStatus("active"))}
                >
                  Reinstate
                </Button>
              ) : null}
              {user.status === "active" && blockedStatus ? (
                <Text size="sm" c="dimmed">The last active admin cannot be suspended.</Text>
              ) : null}
            </Group>
          )}
        </Stack>

        {failed ? <ErrorState message="This change could not be saved. Try again." /> : null}
      </Stack>
    </Paper>
  );
}
