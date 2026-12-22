"use client";

import { Container } from "@mantine/core";
import { EmptyState, ErrorState, LoadingState } from "@milesstill/core";
import { RACE_NO_LONGER_AVAILABLE } from "../../model/followerForm";
import { RaceBody } from "./components/RaceBody";
import { useFollowerRace } from "./hooks/useFollowerRace";

export type RaceFollowerViewProps = {
  /** The link id from the follower's address (`/race/?t=`). */
  linkId: string;
};

// The follower's page (PRD FR-011). Public: no sign-in, phone first. Shows what the athlete chose to share.
export function RaceFollowerView({ linkId }: RaceFollowerViewProps) {
  const { page, refresh, markGone } = useFollowerRace(linkId);

  return (
    <Container size="xs" px="md" py="xl">
      {page.status === "loading" ? <LoadingState label="Loading the race" /> : null}
      {page.status === "gone" ? (
        <EmptyState
          title={RACE_NO_LONGER_AVAILABLE}
          description="The link may have been turned off, or the race may be over."
        />
      ) : null}
      {page.status === "error" ? (
        <ErrorState message="The race page did not load. Check your connection and try again." onRetry={() => void refresh()} />
      ) : null}
      {page.status === "ready" ? (
        <RaceBody race={page.race} linkId={linkId} onPosted={() => void refresh()} onGone={markGone} />
      ) : null}
    </Container>
  );
}
