"use client";

import { Stack, Text, Title } from "@mantine/core";
import { ErrorState, LoadingState, Num } from "@milesstill/core";
import { formatLocalDateTime } from "../../../model/dates";
import type { CheckIn, Race } from "../../../model/records";
import { useRaceDayPorts } from "../../../RaceDayProvider";
import { useLive } from "../hooks/useLive";
import { CheckInForm } from "./CheckInForm";

type Props = { athleteId: string; race: Pick<Race, "shareFields"> };

// Manual check-ins for the race (OQ-10). The list is the owner's own; followers see it only when it is shared.
export function CheckInPanel({ athleteId, race }: Props) {
  const { race: port } = useRaceDayPorts();
  const checkIns = useLive<CheckIn[]>((onValue, onError) => port.subscribeCheckIns(athleteId, onValue, onError), `${athleteId}/checkIns`);

  return (
    <Stack gap="md">
      <Title order={2} size="h3">
        Check-ins
      </Title>
      <Text c="dimmed" size="sm">
        {race.shareFields.checkIns
          ? "Followers can see these check-ins."
          : "Followers cannot see these check-ins, because you have not chosen to share them."}
      </Text>
      {checkIns.error ? (
        <ErrorState message="The check-ins did not load. Try again." onRetry={checkIns.retry} />
      ) : checkIns.value === undefined ? (
        <LoadingState label="Loading check-ins" />
      ) : checkIns.value.length === 0 ? (
        <Text c="dimmed">No check-ins yet.</Text>
      ) : (
        <Stack component="ul" gap="xs" style={{ listStyle: "none", margin: 0, padding: 0 }}>
          {checkIns.value.map((checkIn) => (
            <Text component="li" key={checkIn.id}>
              <Num fw={600}>{formatLocalDateTime(checkIn.time)}</Num>
              {checkIn.place ? <Text component="span" c="dimmed"> · {checkIn.place}</Text> : null}
              <Text component="span" display="block">
                {checkIn.note}
              </Text>
            </Text>
          ))}
        </Stack>
      )}
      <CheckInForm athleteId={athleteId} />
    </Stack>
  );
}
