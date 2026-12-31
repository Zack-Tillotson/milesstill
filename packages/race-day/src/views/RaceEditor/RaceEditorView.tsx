"use client";

import { Stack, Text } from "@mantine/core";
import { ErrorState, LoadingState, PageHeader } from "@milesstill/core";
import { useSession } from "@milesstill/identity";
import { useRace } from "../../hooks/useRace";
import { formatWeekdayDateKey } from "../../model/dates";
import { CheckInPanel } from "./components/CheckInPanel";
import { CommentModeration } from "./components/CommentModeration";
import { LinkPanel } from "./components/LinkPanel";
import { LinkStatusBadge } from "./components/LinkStatusBadge";
import { RaceForm } from "./components/RaceForm";

export type RaceEditorViewProps = {
  /** The full follower link for a link id (PRD FR-011). The route supplies the site's address. */
  raceUrlFor: (linkId: string) => string;
};

// The owner's race on one page (PRD FR-011): its details, the follower link once saved, check-ins, and comment
// moderation. The race is the owner's one race, so there is no list and no choice of race.
export function RaceEditorView({ raceUrlFor }: RaceEditorViewProps) {
  const { uid } = useSession();
  const { race, error, retry, setRace } = useRace();

  if (race === undefined && error) {
    return <ErrorState message="Your race did not load. Check your connection and try again." onRetry={retry} />;
  }
  if (race === undefined) return <LoadingState label="Loading your race" />;

  const now = Date.now();
  return (
    <Stack gap="xl">
      <PageHeader
        title={race ? race.name : "Race"}
        description={race ? formatWeekdayDateKey(race.date) : "Add your race, then save to get a link to share with followers."}
        actions={race ? <LinkStatusBadge race={race} now={now} /> : undefined}
      />
      <RaceForm race={race} onSaved={setRace} />
      {race ? (
        <>
          <LinkPanel race={race} raceUrlFor={raceUrlFor} now={now} />
          <CheckInPanel athleteId={uid} race={race} />
          <CommentModeration
            athleteId={uid}
            commentsEnabled={race.commentsEnabled}
            onCommentsChanged={(commentsEnabled) => setRace({ ...race, commentsEnabled })}
          />
        </>
      ) : (
        <Text c="dimmed" size="sm">
          Check-ins and comments appear here once the race is saved.
        </Text>
      )}
    </Stack>
  );
}
