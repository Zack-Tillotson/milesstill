import { Button, Container, Stack, Text, Title } from "@mantine/core";
import type { ReactNode } from "react";

// The closing band repeats the frame: ink, lilac for the tagline, and the promise. No second boom on the page.
export function ClosingBand({ action }: { action: ReactNode }) {
  return (
    <section aria-labelledby="closing-title" style={{ background: "var(--milestill-ink)", color: "#FFFFFF" }}>
      <Container size="lg" py={{ base: 64, sm: 96 }}>
        <Stack gap="lg" align="flex-start" maw={720}>
          <Title id="closing-title" order={2} fz={{ base: 36, sm: 52 }} fw={800} lh={1.05} c="#FFFFFF">
            There are miles still to go.
          </Title>
          <Text size="lg" style={{ color: "var(--milestill-lilac)" }}>
            We keep track. You keep going.
          </Text>
          {action}
        </Stack>
      </Container>
    </section>
  );
}
