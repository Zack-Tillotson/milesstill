"use client";

import { useMemo } from "react";
import { Anchor, Button, Card, Container, Group, Stack, Text } from "@mantine/core";
import { EmptyState, ErrorState, LoadingState, Num, PageHeader, StatusBadge } from "@milesstill/core";
import { useCoachingPorts } from "../../CoachingProvider";
import { formatDateKey } from "../../format";
import { attentionReasons, countNeedingAttention, needsAttention, sortClientSummaries, type AttentionReason } from "../../model/clients";
import type { ClientSummary, InjurySeverity } from "../../model/records";
import { useLive } from "../../hooks";

export type CoachAthletesViewProps = {
  coachId: string;
  /** The link to one athlete's page, for an athlete id. The app builds it. */
  athleteHref: (athleteId: string) => string;
  /** The link to the invitations page, for the empty state. */
  invitationsHref: string;
};

// The words for each reason. Attention is shown as text as well as color (NFR-002).
const REASON_TEXT: Record<AttentionReason, string> = {
  injury: "Injury needs attention",
  "missed-runs": "Missed a run",
  "unread-messages": "Unread messages",
  "unread-comments": "Unread comments",
};

// How the athlete described the worst of them, in the athlete's own steps.
const INJURY_TEXT: Record<InjurySeverity, string> = {
  noticed: "noticed",
  managing: "being managed",
  "needs-attention": "needing attention",
};

export function CoachAthletesView({ coachId, athleteHref, invitationsHref }: CoachAthletesViewProps) {
  const ports = useCoachingPorts();
  const list = useLive<ClientSummary[]>(
    (onValue, onError) => ports.clients.subscribe(coachId, onValue, onError),
    coachId,
  );
  const sorted = useMemo(() => (list.status === "ready" ? sortClientSummaries(list.value) : null), [list]);
  const attention = list.status === "ready" ? countNeedingAttention(list.value) : 0;

  return (
    <Container size="md" py="md">
      <Stack gap="lg">
        <PageHeader
          title="Athletes"
          description={
            list.status === "ready" && list.value.length > 0
              ? attention > 0
                ? `${attention} of ${list.value.length} need attention.`
                : "No athlete needs attention today."
              : "Your athletes, and who needs attention."
          }
        />

        {list.status === "loading" ? <LoadingState label="Loading athletes" /> : null}
        {list.status === "error" ? (
          <ErrorState message="We could not load your athletes. Check your connection and try again." />
        ) : null}

        {sorted && sorted.length === 0 ? (
          <EmptyState
            title="No athletes yet"
            description="Invite an athlete with a link. They appear here once they accept."
            action={
              <Button component="a" href={invitationsHref}>
                Create an invitation
              </Button>
            }
          />
        ) : null}

        {sorted && sorted.length > 0 ? (
          <Stack gap="sm" component="ul" style={{ listStyle: "none", padding: 0, margin: 0 }}>
            {sorted.map((athlete) => (
              <AthleteRow key={athlete.athleteId} athlete={athlete} href={athleteHref(athlete.athleteId)} />
            ))}
          </Stack>
        ) : null}
      </Stack>
    </Container>
  );
}

/** One athlete on the roster. Exported so its lines can be tested without the live roster. */
export function AthleteRow({ athlete, href }: { athlete: ClientSummary; href: string }) {
  const reasons = attentionReasons(athlete);
  const flagged = needsAttention(athlete);
  return (
    <Card component="li" withBorder padding="md" data-attention={flagged || undefined}>
      <Stack gap="xs">
        <Group justify="space-between" align="flex-start" wrap="wrap" gap="sm">
          <Anchor href={href} fw={600} size="md">
            {athlete.displayName}
          </Anchor>
          {flagged ? <StatusBadge status="error">Needs attention</StatusBadge> : null}
        </Group>

        <Text size="sm" c="dimmed">
          {athlete.lastLogDate ? `Last log ${formatDateKey(athlete.lastLogDate)}` : "No runs logged yet"}
        </Text>

        <Text size="sm">
          Last 7 days: <Num>{athlete.completedRuns7d}</Num> of <Num>{athlete.plannedRuns7d}</Num> planned runs done,{" "}
          <Num>{athlete.missedRuns7d}</Num> missed.
        </Text>

        <Text size="sm">
          <Num>{athlete.unreadMessages}</Num> unread {athlete.unreadMessages === 1 ? "message" : "messages"},{" "}
          <Num>{athlete.unreadComments}</Num> unread {athlete.unreadComments === 1 ? "comment" : "comments"}.
        </Text>

        {athlete.strengthPlanned7d || athlete.strengthSessions7d ? (
          <Text size="sm">
            <Num>{athlete.strengthSessions7d ?? 0}</Num> strength {(athlete.strengthSessions7d ?? 0) === 1 ? "session" : "sessions"} in the last 7
            days{athlete.strengthPlanned7d ? <>, <Num>{athlete.strengthPlanned7d}</Num> planned</> : null}.
          </Text>
        ) : null}

        {athlete.openInjuries ? (
          <Text size="sm">
            <Num>{athlete.openInjuries}</Num> open {athlete.openInjuries === 1 ? "injury" : "injuries"}
            {athlete.worstInjury ? `, the worst ${INJURY_TEXT[athlete.worstInjury]}` : ""}.
          </Text>
        ) : null}

        {reasons.length > 0 ? (
          <Text size="sm" fw={600} c="error">
            {reasons.map((r) => REASON_TEXT[r]).join(". ")}.
          </Text>
        ) : null}
      </Stack>
    </Card>
  );
}
