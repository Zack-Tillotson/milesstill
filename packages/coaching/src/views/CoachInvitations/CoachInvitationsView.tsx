"use client";

import { useMemo, useState, type FormEvent } from "react";
import { Alert, Button, Card, Container, Group, Stack, Text, TextInput } from "@mantine/core";
import { ConfirmButton, CopyLinkField, EmptyState, ErrorState, LoadingState, PageHeader, StatusBadge } from "@milesstill/core";
import { useCoachingPorts } from "../../CoachingProvider";
import { formatInstant } from "../../format";
import { ATHLETE_LABEL_MAX, actionErrorMessage, cleanAthleteLabel, invitationRows, type InvitationRow } from "../../model/invitations";
import type { Invitation, InvitationStatus } from "../../model/records";
import { useLive } from "../../hooks";

export type CoachInvitationsViewProps = {
  /** The signed-in coach. Their invitations are listed. */
  coachId: string;
  /** The full invitation link for an id, with the origin the app is served from. */
  inviteUrlFor: (invitationId: string) => string;
};

const STATUS_BADGE: Record<InvitationStatus, { status: "info" | "success" | "warning" | "neutral"; label: string }> = {
  pending: { status: "info", label: "Open" },
  accepted: { status: "success", label: "Accepted" },
  revoked: { status: "neutral", label: "Revoked" },
  expired: { status: "warning", label: "Expired" },
};

type Created = { invitationId: string; expiresAt: number; url: string };

export function CoachInvitationsView({ coachId, inviteUrlFor }: CoachInvitationsViewProps) {
  const ports = useCoachingPorts();
  const list = useLive<Invitation[]>(
    (onValue, onError) => ports.invitations.subscribe(coachId, onValue, onError),
    coachId,
  );
  const [label, setLabel] = useState("");
  const [creating, setCreating] = useState(false);
  const [created, setCreated] = useState<Created | null>(null);
  const [error, setError] = useState<string | null>(null);

  // The derived status is read at render time, so an open invitation shows as expired once its day has passed.
  const rows: InvitationRow[] | null = useMemo(
    () => (list.status === "ready" ? invitationRows(list.value, Date.now()) : null),
    [list],
  );

  async function create(event: FormEvent) {
    event.preventDefault();
    setCreating(true);
    setError(null);
    try {
      const result = await ports.invitations.create({ athleteLabel: cleanAthleteLabel(label) });
      setCreated({ ...result, url: inviteUrlFor(result.invitationId) });
      setLabel("");
    } catch (err) {
      setError(actionErrorMessage(err, "We could not create the invitation. Try again."));
    } finally {
      setCreating(false);
    }
  }

  async function revoke(invitationId: string) {
    setError(null);
    try {
      await ports.invitations.revoke(invitationId);
    } catch (err) {
      setError(actionErrorMessage(err, "We could not revoke that invitation. Refresh and try again."));
    }
  }

  return (
    <Container size="md" py="md">
      <Stack gap="xl">
        <PageHeader
          title="Invitations"
          description="Invite an athlete with a link. The link is valid for one day and works once. Send it only to the athlete."
        />

        <Card withBorder padding="lg" component="section" aria-labelledby="new-invitation">
          <Stack gap="md">
            <Text id="new-invitation" component="h2" fw={600}>
              New invitation
            </Text>
            <form onSubmit={create}>
              <Stack gap="sm">
                <TextInput
                  label="Athlete's name (optional)"
                  description="Only for your list. The athlete does not see it."
                  value={label}
                  maxLength={ATHLETE_LABEL_MAX}
                  onChange={(event) => setLabel(event.currentTarget.value)}
                />
                <Group>
                  <Button type="submit" loading={creating}>
                    Create invitation
                  </Button>
                </Group>
              </Stack>
            </form>

            {created ? (
              <Stack gap="xs" aria-live="polite">
                <CopyLinkField label="Invitation link" value={created.url} copiedLabel="Copied" />
                <Text size="sm" c="dimmed">
                  Valid for one day and one use. It expires {formatInstant(created.expiresAt)}.
                </Text>
              </Stack>
            ) : null}

            {error ? (
              <Alert color="error" variant="light" title="Something did not work">
                {error}
              </Alert>
            ) : null}
          </Stack>
        </Card>

        <Stack gap="sm" component="section" aria-labelledby="your-invitations">
          <Text id="your-invitations" component="h2" fw={600}>
            Your invitations
          </Text>
          {list.status === "loading" ? <LoadingState label="Loading invitations" /> : null}
          {list.status === "error" ? (
            <ErrorState message="We could not load your invitations. Check your connection and try again." />
          ) : null}
          {rows && rows.length === 0 ? (
            <EmptyState
              title="No invitations yet"
              description="Create one above and send the link to an athlete."
            />
          ) : null}
          {rows && rows.length > 0 ? (
            <Stack gap="sm" component="ul" style={{ listStyle: "none", padding: 0, margin: 0 }}>
              {rows.map((row) => (
                <Card key={row.id} component="li" withBorder padding="md">
                  <Group justify="space-between" align="flex-start" wrap="wrap" gap="sm">
                    <Stack gap={4} style={{ flex: "1 1 220px", minWidth: 0 }}>
                      <Text fw={600}>{row.athleteLabel ?? "No name given"}</Text>
                      <Text size="sm" c="dimmed">
                        {row.derivedStatus === "pending" ? `Expires ${formatInstant(row.expiresAt)}` : null}
                        {row.derivedStatus === "accepted" && row.acceptedAt ? `Accepted ${formatInstant(row.acceptedAt)}` : null}
                        {row.derivedStatus === "expired" ? `Expired ${formatInstant(row.expiresAt)}` : null}
                        {row.derivedStatus === "revoked" ? "Cancelled before it was used" : null}
                      </Text>
                    </Stack>
                    <Group gap="sm">
                      <StatusBadge status={STATUS_BADGE[row.derivedStatus].status}>{STATUS_BADGE[row.derivedStatus].label}</StatusBadge>
                      {row.revocable ? (
                        <ConfirmButton
                          label="Revoke"
                          confirmLabel="Confirm revoke"
                          variant="light"
                          onConfirm={() => void revoke(row.id)}
                        />
                      ) : null}
                    </Group>
                  </Group>
                </Card>
              ))}
            </Stack>
          ) : null}
        </Stack>
      </Stack>
    </Container>
  );
}
