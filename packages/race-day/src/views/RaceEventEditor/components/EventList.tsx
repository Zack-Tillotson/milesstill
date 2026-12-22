"use client";

import { Anchor, Button, Group, Paper, Stack, Text, Title } from "@mantine/core";
import { EmptyState, ErrorState, LoadingState, Num, PageHeader } from "@milesstill/core";
import { deactivationStatement } from "../../../model/deactivation";
import { formatWeekdayDateKey } from "../../../model/dates";
import { NEW_RACE_EVENT } from "../../../model/eventForm";
import { ownerComments } from "../../../model/eventList";
import type { CheckIn, RaceComment, RaceEvent } from "../../../model/records";
import { useRaceDayPorts } from "../../../RaceDayProvider";
import { useLive } from "../hooks/useLive";
import { LinkStatusBadge } from "./LinkStatusBadge";

type Props = { athleteId: string; pageHref: (eventId?: string) => string };

// The athlete's races, newest first. Each row reads its own check-in and comment counts live.
export function EventList({ athleteId, pageHref }: Props) {
  const { events } = useRaceDayPorts();
  const list = useLive<RaceEvent[]>((onValue, onError) => events.subscribeEvents(athleteId, onValue, onError), athleteId);
  const createButton = (
    <Button component="a" href={pageHref(NEW_RACE_EVENT)}>
      Create a race
    </Button>
  );

  return (
    <Stack gap="lg">
      <PageHeader
        title="Race Day"
        description="Make a page for a race you are running. Share its link with friends and family, and post check-ins as the race goes on."
        actions={createButton}
      />
      {list.error ? (
        <ErrorState message="Your races did not load. Check your connection and try again." onRetry={list.retry} />
      ) : list.value === undefined ? (
        <LoadingState label="Loading your races" />
      ) : list.value.length === 0 ? (
        <EmptyState
          title="No races yet"
          description="Add a race you are training for. Once it is saved, you get a link to share with followers."
          action={createButton}
        />
      ) : (
        <Stack component="ul" gap="sm" style={{ listStyle: "none", margin: 0, padding: 0 }}>
          {list.value.map((event) => (
            <li key={event.id}>
              <EventRow athleteId={athleteId} event={event} href={pageHref(event.id)} />
            </li>
          ))}
        </Stack>
      )}
    </Stack>
  );
}

function EventRow({ athleteId, event, href }: { athleteId: string; event: RaceEvent; href: string }) {
  const { events } = useRaceDayPorts();
  const checkIns = useLive<CheckIn[]>((onValue, onError) => events.subscribeCheckIns(athleteId, event.id, onValue, onError), `${athleteId}/${event.id}/checkIns`);
  const comments = useLive<RaceComment[]>((onValue, onError) => events.subscribeComments(event.id, onValue, onError), `${event.id}/comments`);
  const now = Date.now();
  const checkInCount = checkIns.value?.length ?? "…";
  const commentCount = comments.value ? ownerComments(comments.value).length : "…";

  return (
    <Paper withBorder p="md" radius="md">
      <Group justify="space-between" align="flex-start" wrap="nowrap" gap="sm">
        <Stack gap={4} miw={0}>
          <Title order={2} size="h4">
            {event.name}
          </Title>
          <Text c="dimmed">{formatWeekdayDateKey(event.date)}</Text>
        </Stack>
        <LinkStatusBadge event={event} now={now} />
      </Group>
      <Text mt="sm">
        <Num>{checkInCount}</Num> check-ins · <Num>{commentCount}</Num> comments
      </Text>
      <Text size="sm" c="dimmed">
        {deactivationStatement(event, now)}
      </Text>
      <Group mt="sm">
        <Anchor href={href} fw={600}>
          Open {event.name}
        </Anchor>
      </Group>
    </Paper>
  );
}
