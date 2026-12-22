"use client";

import { useEffect, useState } from "react";
import { Avatar, Card, Container, Group, Stack, Text, Title } from "@mantine/core";
import { EmptyState, ErrorState, LoadingState } from "@milesstill/core";
import { useCoachingPorts } from "../../CoachingProvider";
import type { CoachProfile } from "../../model/records";

export type PublicCoachProfileViewProps = {
  /** The coach id from `?c=`. Undefined when the link has none. */
  coachId?: string;
};

type LoadState =
  | { status: "loading" }
  | { status: "error"; message: string }
  | { status: "ready"; profile: CoachProfile | null };

// Read-only and phone-first. Anyone can open it, signed in or not.
export function PublicCoachProfileView({ coachId }: PublicCoachProfileViewProps) {
  const ports = useCoachingPorts();
  const [state, setState] = useState<LoadState>({ status: "loading" });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!coachId) return;
    let active = true;
    setState({ status: "loading" });
    ports.profiles
      .get(coachId)
      .then((profile) => {
        if (active) setState({ status: "ready", profile });
      })
      .catch((error: Error) => {
        if (active) setState({ status: "error", message: error.message });
      });
    return () => {
      active = false;
    };
  }, [ports, coachId, attempt]);

  if (!coachId) return <Shell><NotFound /></Shell>;
  if (state.status === "loading") return <Shell><LoadingState label="Loading profile" /></Shell>;
  if (state.status === "error") {
    return (
      <Shell>
        <ErrorState message="We could not load this profile. Check your connection and try again." onRetry={() => setAttempt((n) => n + 1)} />
      </Shell>
    );
  }
  if (!state.profile) return <Shell><NotFound /></Shell>;

  const profile = state.profile;
  return (
    <Shell>
      <Stack gap="lg">
        <Group gap="md" wrap="nowrap" align="center">
          <Avatar src={profile.photoURL} alt="" size={80} radius="xl" color="gray">
            {initials(profile.displayName)}
          </Avatar>
          <Title order={1} size="h2">
            {profile.displayName}
          </Title>
        </Group>

        {profile.bio ? <Text style={{ whiteSpace: "pre-line" }}>{profile.bio}</Text> : null}

        {profile.qualifications.length > 0 ? (
          <Stack gap="xs" component="section" aria-labelledby="qualifications">
            <Text id="qualifications" component="h2" fw={600}>Qualifications</Text>
            <Stack gap={4} component="ul" style={{ paddingLeft: "1.25rem", margin: 0 }}>
              {profile.qualifications.map((q) => (
                <Text component="li" key={q}>{q}</Text>
              ))}
            </Stack>
          </Stack>
        ) : null}

        {profile.offerings.length > 0 ? (
          <Stack gap="sm" component="section" aria-labelledby="offerings">
            <Text id="offerings" component="h2" fw={600}>Offerings</Text>
            {profile.offerings.map((offering) => (
              <Card key={offering.id} withBorder padding="md" component="article">
                <Stack gap={4}>
                  <Group justify="space-between" align="flex-start" wrap="wrap" gap="sm">
                    <Text component="h3" fw={600}>{offering.name}</Text>
                    {offering.priceText ? <Text fw={600}>{offering.priceText}</Text> : null}
                  </Group>
                  {offering.description ? <Text size="sm" c="dimmed" style={{ whiteSpace: "pre-line" }}>{offering.description}</Text> : null}
                </Stack>
              </Card>
            ))}
            <Text size="sm" c="dimmed">
              Pricing is shown for information. Payment is handled between you and the coach.
            </Text>
          </Stack>
        ) : null}
      </Stack>
    </Shell>
  );
}

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <Container size="xs" py="lg" px="md">
      {children}
    </Container>
  );
}

function NotFound() {
  return (
    <EmptyState
      title="We could not find this coach"
      description="Check the link, or ask the coach for the link again."
    />
  );
}

function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]!.toUpperCase())
    .join("");
}
