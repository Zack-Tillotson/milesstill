"use client";

import Link from "next/link";
import { Button, Container, Stack, Text, Title } from "@mantine/core";
import { CoachNote } from "@milestill/core";
import { SiteHeader } from "../Shared/SiteHeader";
import { useAuth } from "../../auth/AuthProvider";

// The public front page. Anyone can read it. Signed-in users still see it, with the header changed.
export function LandingView() {
  const { status } = useAuth();
  return (
    <>
      <SiteHeader />
      <Container size="sm" py={64}>
        <Stack gap="lg">
          <Title order={1} fw={800} lh={1.05}>
            We keep track.<br />You keep going.
          </Title>
          <Text size="lg" c="dimmed" maw={560}>
            Miles Still is for the ordinary miles, and how they felt. Your coach plans the week, you log the run, and the plan listens.
          </Text>
          <div>
            {status === "signed-in" ? (
              <Button component={Link} href="/app/" size="lg">Open app</Button>
            ) : (
              <Button component={Link} href="/sign-in/" size="lg" disabled={status === "loading"}>
                Log in with Google
              </Button>
            )}
          </div>
          <CoachNote context="Week 3">
            Why this week: back-to-back long runs teach your legs to run tired. Keep both easy.
          </CoachNote>
        </Stack>
      </Container>
    </>
  );
}
