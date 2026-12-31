"use client";

import { Stack, Text, Title } from "@mantine/core";
import { CopyLinkField } from "@milesstill/core";
import { deactivationStatement, linkStatusOf } from "../../../model/deactivation";
import type { Race } from "../../../model/records";

type Props = { race: Race; raceUrlFor: (linkId: string) => string; now: number };

// The follower link, shared offline by the athlete (PRD FR-011). The end date is stated in plain words.
export function LinkPanel({ race, raceUrlFor, now }: Props) {
  const status = linkStatusOf(race, now);
  return (
    <Stack gap="sm">
      <Title order={2} size="h3">
        Follower link
      </Title>
      <CopyLinkField label="Follower link" value={raceUrlFor(race.linkId)} />
      <Text>{deactivationStatement(race, now)}</Text>
      {status === "active" ? (
        <Text c="dimmed" size="sm">
          Send this link yourself, for example by text message. Anyone with it can open the page until it stops working.
        </Text>
      ) : null}
      {status === "off" ? (
        <Text c="dimmed" size="sm">
          The link is off, so followers cannot open the page. Turn it on in the details above.
        </Text>
      ) : null}
      {status === "ended" ? (
        <Text c="dimmed" size="sm">
          The race has ended, so followers can no longer open the page.
        </Text>
      ) : null}
    </Stack>
  );
}
