"use client";

import { Alert, Stack, Text, Title } from "@mantine/core";
import { CoachNote, Num } from "@milesstill/core";
import { useUnits } from "@milesstill/identity";
import { formatLocalDateTime, formatWeekdayDateKey } from "../../../model/dates";
import { raceFigures } from "../../../model/goals";
import type { PublicRace } from "../../../model/records";
import { CommentForm } from "./CommentForm";

type Props = {
  race: PublicRace;
  linkId: string;
  onPosted: () => void;
  onGone: () => void;
};

// What a follower sees once the race loads. Only what the athlete shared appears (PRD NFR-005).
export function RaceBody({ race, linkId, onPosted, onGone }: Props) {
  // The race's own unit applies to everyone. Without one, a signed-in viewer sees their setting, and a visitor sees miles.
  const { units: viewerUnits } = useUnits();
  const figures = raceFigures({ goalDistanceMetres: race.goalDistanceMetres }, race.units ?? viewerUnits);
  return (
    <Stack gap="xl">
      <Stack gap={4}>
        <Title order={1}>{race.name}</Title>
        <Text c="dimmed">{formatWeekdayDateKey(race.date)}</Text>
        {figures.map((figure) => (
          <Text key={figure.term}>
            <Text component="span" c="dimmed">{figure.term} </Text>
            <Num fw={600}>{figure.value}</Num>
          </Text>
        ))}
      </Stack>

      {race.coachNotes ? <CoachNote>{race.coachNotes}</CoachNote> : null}

      <Stack component="section" gap="sm" aria-labelledby="race-check-ins">
        <Title order={2} size="h3" id="race-check-ins">
          Check-ins
        </Title>
        {race.checkIns.length === 0 ? (
          <Text c="dimmed">No check-ins yet.</Text>
        ) : (
          <Stack component="ul" gap="md" style={{ listStyle: "none", margin: 0, padding: 0 }}>
            {race.checkIns.map((checkIn) => (
              <Stack component="li" key={checkIn.id} gap={2}>
                <Text size="sm">
                  <Num fw={600}>{formatLocalDateTime(checkIn.time)}</Num>
                  {checkIn.place ? <Text component="span" c="dimmed"> · {checkIn.place}</Text> : null}
                </Text>
                <Text>{checkIn.note}</Text>
              </Stack>
            ))}
          </Stack>
        )}
      </Stack>

      <Stack component="section" gap="sm" aria-labelledby="race-comments">
        <Title order={2} size="h3" id="race-comments">
          Comments
        </Title>
        <Text size="sm" c="dimmed">
          Comments are public and named.
        </Text>
        {race.comments.length === 0 ? (
          <Text c="dimmed">No comments yet.</Text>
        ) : (
          <Stack component="ul" gap="md" style={{ listStyle: "none", margin: 0, padding: 0 }}>
            {race.comments.map((comment) => (
              <Stack component="li" key={comment.id} gap={2}>
                <Text size="sm">
                  <Text component="span" fw={600}>
                    {comment.authorName}
                  </Text>
                  <Text component="span" c="dimmed">
                    {" "}
                    · {formatLocalDateTime(comment.createdAt)}
                  </Text>
                </Text>
                <Text>{comment.text}</Text>
              </Stack>
            ))}
          </Stack>
        )}

        {race.commentsEnabled ? (
          <CommentForm linkId={linkId} onPosted={onPosted} onGone={onGone} />
        ) : (
          <Alert color="gray" variant="light">
            Comments are off for this race.
          </Alert>
        )}
      </Stack>
    </Stack>
  );
}
