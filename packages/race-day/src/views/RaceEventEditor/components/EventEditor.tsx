"use client";

import { useEffect, useState } from "react";
import { Anchor, Group, Stack, Text } from "@mantine/core";
import { EmptyState, ErrorState, LoadingState, PageHeader } from "@milesstill/core";
import { formatWeekdayDateKey } from "../../../model/dates";
import type { RaceEvent } from "../../../model/records";
import { useRaceDayPorts } from "../../../RaceDayProvider";
import { CheckInPanel } from "./CheckInPanel";
import { CommentModeration } from "./CommentModeration";
import { EventForm } from "./EventForm";
import { LinkPanel } from "./LinkPanel";
import { LinkStatusBadge } from "./LinkStatusBadge";

type Props = {
  athleteId: string;
  /** Undefined to create a race. Otherwise the event to edit. */
  eventId?: string;
  pageHref: (eventId?: string) => string;
  raceUrlFor: (linkId: string) => string;
  /** Called once a new race is saved, with its id. */
  onCreated: (eventId: string) => void;
};

type State =
  | { status: "loading" }
  | { status: "ready"; event: RaceEvent | null }
  | { status: "missing" }
  | { status: "error" };

// One race: its details, the follower link once saved, check-ins, and comment moderation. Views are keyed on the event,
// so a newly created race reloads from the database with its link.
export function EventEditor({ athleteId, eventId, pageHref, raceUrlFor, onCreated }: Props) {
  const { events } = useRaceDayPorts();
  const [state, setState] = useState<State>(eventId === undefined ? { status: "ready", event: null } : { status: "loading" });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (eventId === undefined) return;
    let current = true;
    setState({ status: "loading" });
    events.getEvent(athleteId, eventId).then(
      (event) => {
        if (current) setState(event ? { status: "ready", event } : { status: "missing" });
      },
      () => {
        if (current) setState({ status: "error" });
      },
    );
    return () => {
      current = false;
    };
  }, [events, athleteId, eventId, attempt]);

  const now = Date.now();

  if (state.status === "loading") return <LoadingState label="Loading the race" />;
  if (state.status === "error") {
    return <ErrorState message="This race did not load. Check your connection and try again." onRetry={() => setAttempt((n) => n + 1)} />;
  }
  if (state.status === "missing") {
    return (
      <EmptyState
        title="This race is not in your list"
        description="It may have been removed, or the link may be to another account."
        action={<Anchor href={pageHref()}>Back to Race Day</Anchor>}
      />
    );
  }

  const event = state.event;
  const updateEvent = (next: RaceEvent) => setState({ status: "ready", event: next });

  return (
    <Stack gap="xl">
      <PageHeader
        title={event ? event.name : "New race"}
        back={<Anchor href={pageHref()}>All races</Anchor>}
        description={event ? formatWeekdayDateKey(event.date) : "Add the race details, then save to get a link to share with followers."}
        actions={event ? <LinkStatusBadge event={event} now={now} /> : undefined}
      />
      <EventForm
        event={event}
        onSaved={(saved, created) => {
          updateEvent(saved);
          if (created) onCreated(saved.id);
        }}
      />
      {event ? (
        <>
          <LinkPanel event={event} raceUrlFor={raceUrlFor} now={now} />
          <CheckInPanel athleteId={athleteId} event={event} />
          <CommentModeration
            eventId={event.id}
            commentsEnabled={event.commentsEnabled}
            onCommentsChanged={(commentsEnabled) => setState((s) => (s.status === "ready" && s.event ? { status: "ready", event: { ...s.event, commentsEnabled } } : s))}
          />
        </>
      ) : (
        <Group>
          <Text c="dimmed" size="sm">
            Check-ins and comments appear here once the race is saved.
          </Text>
        </Group>
      )}
    </Stack>
  );
}
