import Link from "next/link";
import { Button, Container, Group, Stack, Text, Title } from "@mantine/core";
import { DuskRidge } from "@milestill/core";
import type { CSSProperties, ReactNode } from "react";
import { Eyebrow } from "./Eyebrow";

// The brand's front page opens on an ink band (identity.md, section 5a: "Frame"). The dusk ridge sits at the
// foot of the band, and its one lime point of light is the only boom on the page.
// A white outline button for ink surfaces. The primary action stays the interactive blue.
const ghostOnInk = {
  "--button-color": "#FFFFFF",
  "--button-bd": "1px solid #FFFFFF",
  "--button-hover": "rgba(255, 255, 255, 0.12)",
} as CSSProperties;

export function Hero({ action }: { action: ReactNode }) {
  return (
    <section aria-labelledby="hero-title" style={{ background: "var(--milestill-ink)", color: "#FFFFFF", overflow: "hidden" }}>
      <Container size="lg" pt={{ base: 48, sm: 80 }} pb={{ base: 32, sm: 48 }}>
        <Stack gap="lg" maw={760}>
          <Eyebrow tone="lilac">A record of the ordinary miles</Eyebrow>
          <Title id="hero-title" order={1} fz={{ base: 36, sm: 44 }} fw={800} lh={1.05} c="#FFFFFF">
            We keep track.
            <br />
            You keep going.
          </Title>
          <Text size="lg" maw={560} style={{ color: "var(--milestill-lilac)" }}>
            Miles Still is for the Tuesday eight kilometres in the rain, the long run that went slower than planned, and the
            week nobody sees. It keeps an honest record of what you did and how it felt.
          </Text>
          <Group gap="md" mt="xs">
            {action}
            <Button component={Link} href="#story" variant="outline" size="lg" style={ghostOnInk}>
              Read the story
            </Button>
          </Group>
        </Stack>
      </Container>
      <div style={{ marginTop: 48 }}>
        <DuskRidge />
      </div>
    </section>
  );
}
