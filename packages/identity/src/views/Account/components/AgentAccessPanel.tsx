"use client";

import { useState } from "react";
import { Badge, Button, Checkbox, Group, Paper, Select, Stack, Text, TextInput } from "@mantine/core";
import { CopyLinkField, ErrorState, LoadingState, icons } from "@milesstill/core";
import { AGENT_KEYS_PER_ACCOUNT, AGENT_KEY_LIFETIMES_DAYS, AGENT_KEY_NAME_MAX, AGENT_SCOPE_INFO, DEFAULT_AGENT_KEY_LIFETIME_DAYS, agentKeyStatus, scopesAllowedFor, type AgentKeySummary, type AgentScope } from "../../../model/agentKeys";
import type { Role } from "../../../roles";
import { useLoad } from "../../../hooks/useLoad";
import { useIdentityPorts } from "../../../IdentityProvider";

export type AgentAccessPanelProps = {
  /** The account's roles. They decide which scopes a key may hold. */
  roles: Role[];
};

type CreatedKey = { key: string; name: string; expiresAt: number };

const STATUS_LABEL = { active: "Active", expired: "Expired", revoked: "Revoked" } as const;
const STATUS_COLOR = { active: "teal", expired: "yellow", revoked: "gray" } as const;
const dateFormat = new Intl.DateTimeFormat("en-US", { day: "numeric", month: "short", year: "numeric" });
const dateOf = (ms: number) => dateFormat.format(new Date(ms));

function messageOf(error: unknown, fallback: string): string {
  return error instanceof Error && error.message ? error.message : fallback;
}

// Lets an AI agent act for the signed-in person (D-124). The key is shown once, when it is made, and can be revoked at any time.
export function AgentAccessPanel({ roles }: AgentAccessPanelProps) {
  const ports = useIdentityPorts();
  const keys = useLoad(() => ports.agentKeys.list(), [ports]);
  const [name, setName] = useState("");
  const [scopes, setScopes] = useState<AgentScope[]>([]);
  const [lifetime, setLifetime] = useState(String(DEFAULT_AGENT_KEY_LIFETIME_DAYS));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | undefined>(undefined);
  const [created, setCreated] = useState<CreatedKey | undefined>(undefined);
  const [revokingId, setRevokingId] = useState<string | undefined>(undefined);

  const now = Date.now();
  const list: AgentKeySummary[] = keys.data ?? [];
  const activeCount = list.filter((key) => agentKeyStatus(key, now) === "active").length;
  const atLimit = activeCount >= AGENT_KEYS_PER_ACCOUNT;
  const allowed = scopesAllowedFor(roles);
  const groups = [
    { label: "Reading", scopes: allowed.filter((scope) => !AGENT_SCOPE_INFO[scope].write) },
    { label: "Changing data", scopes: allowed.filter((scope) => AGENT_SCOPE_INFO[scope].write) },
  ];

  async function makeKey() {
    setBusy(true);
    setError(undefined);
    try {
      const result = await ports.agentKeys.create({ name: name.trim(), scopes, lifetimeDays: Number(lifetime) });
      setCreated({ key: result.key, name: name.trim(), expiresAt: result.expiresAt });
      setName("");
      setScopes([]);
      keys.reload();
    } catch (caught) {
      setError(messageOf(caught, "The key could not be made. Try again."));
    } finally {
      setBusy(false);
    }
  }

  async function revoke(keyId: string) {
    setError(undefined);
    try {
      await ports.agentKeys.revoke(keyId);
      setRevokingId(undefined);
      keys.reload();
    } catch (caught) {
      setError(messageOf(caught, "The key could not be revoked. Try again."));
    }
  }

  return (
    <Paper withBorder p="lg" radius="md">
      <Stack gap="lg">
        <Stack gap={4}>
          <Text fw={600}>Agent access</Text>
          <Text c="dimmed" size="sm">
            Let an AI agent act for you in Miles Still. A key works only within the scopes you choose, and only for your own data. Revoke it at any time.
          </Text>
        </Stack>

        {created ? (
          <Paper withBorder p="md" radius="md" bg="var(--mantine-color-default-hover)">
            <Stack gap="sm">
              <Text fw={600}>{created.name} is ready</Text>
              <Text size="sm">
                Copy this key now. It is shown once and cannot be seen again. Keep it where your agent can read it, such as an environment variable.
              </Text>
              <CopyLinkField label="Agent key" value={created.key} />
              <Text c="dimmed" size="sm">Expires {dateOf(created.expiresAt)}.</Text>
              <Group>
                <Button variant="default" onClick={() => setCreated(undefined)}>Done</Button>
              </Group>
            </Stack>
          </Paper>
        ) : null}

        <Stack gap="md">
          <TextInput
            label="Name"
            description="What the key is for, such as Training assistant."
            value={name}
            maxLength={AGENT_KEY_NAME_MAX}
            onChange={(event) => setName(event.currentTarget.value)}
            disabled={atLimit}
          />

          <Checkbox.Group label="Scopes" description="Choose the smallest set the agent needs." value={scopes} onChange={(value) => setScopes(value as AgentScope[])}>
            <Stack gap="md" mt="xs">
              {groups.filter((group) => group.scopes.length > 0).map((group) => (
                <Stack key={group.label} gap="xs">
                  <Text size="sm" c="dimmed">{group.label}</Text>
                  {group.scopes.map((scope) => (
                    <Checkbox key={scope} value={scope} label={AGENT_SCOPE_INFO[scope].label} disabled={atLimit} />
                  ))}
                </Stack>
              ))}
            </Stack>
          </Checkbox.Group>

          <Select
            label="Lasts"
            value={lifetime}
            onChange={(value) => value && setLifetime(value)}
            data={AGENT_KEY_LIFETIMES_DAYS.map((days) => ({ value: String(days), label: `${days} days` }))}
            allowDeselect={false}
            disabled={atLimit}
            w={{ base: "100%", sm: 200 }}
          />

          {atLimit ? (
            <Text size="sm" c="dimmed">An account can hold {AGENT_KEYS_PER_ACCOUNT} keys at once. Revoke one first.</Text>
          ) : null}

          <Group>
            <Button
              leftSection={<icons.key size={18} weight="duotone" />}
              onClick={makeKey}
              loading={busy}
              disabled={atLimit || name.trim() === "" || scopes.length === 0}
            >
              Make key
            </Button>
          </Group>
        </Stack>

        {error ? <Text c="red" size="sm" role="alert">{error}</Text> : null}

        <Stack gap="sm">
          <Text fw={600} size="sm">Your keys</Text>
          {keys.loading ? <LoadingState label="Loading your keys" /> : null}
          {keys.error ? <ErrorState message="Your keys could not be loaded." onRetry={keys.reload} /> : null}
          {!keys.loading && !keys.error && list.length === 0 ? <Text c="dimmed" size="sm">No keys yet.</Text> : null}
          {list.map((key) => {
            const status = agentKeyStatus(key, now);
            return (
              <Paper key={key.keyId} withBorder p="md" radius="md">
                <Stack gap="xs">
                  <Group justify="space-between" wrap="nowrap" align="flex-start">
                    <Text fw={600} style={{ overflowWrap: "anywhere" }}>{key.name}</Text>
                    <Badge variant="light" color={STATUS_COLOR[status]}>{STATUS_LABEL[status]}</Badge>
                  </Group>
                  <Text size="sm" c="dimmed">
                    {key.scopes.map((scope) => AGENT_SCOPE_INFO[scope].label).join(". ")}.
                  </Text>
                  <Text size="sm" c="dimmed">
                    Created {dateOf(key.createdAt)}. {status === "revoked" && key.revokedAt !== undefined
                      ? `Revoked ${dateOf(key.revokedAt)}.`
                      : `Expires ${dateOf(key.expiresAt)}.`}{" "}
                    Last used {key.lastUsedAt !== undefined ? dateOf(key.lastUsedAt) : "never"}.
                  </Text>
                  {status === "active" ? (
                    revokingId === key.keyId ? (
                      <Group gap="sm">
                        <Text size="sm">Revoke this key? It stops working on the next request.</Text>
                        <Button color="red" size="xs" onClick={() => revoke(key.keyId)}>Revoke key</Button>
                        <Button variant="default" size="xs" onClick={() => setRevokingId(undefined)}>Keep key</Button>
                      </Group>
                    ) : (
                      <Group>
                        <Button variant="subtle" color="red" size="xs" onClick={() => setRevokingId(key.keyId)}>Revoke</Button>
                      </Group>
                    )
                  ) : null}
                </Stack>
              </Paper>
            );
          })}
        </Stack>
      </Stack>
    </Paper>
  );
}
