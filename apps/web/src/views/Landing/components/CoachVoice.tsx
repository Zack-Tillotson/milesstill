import { Container, Stack, Text, Title } from "@mantine/core";
import { CoachNote } from "@milestill/core";
import { Eyebrow } from "./Eyebrow";

// The coach's voice (personality.md): calm, plain, specific. The sample is one of the agreed voice samples.
export function CoachVoice() {
  return (
    <section aria-labelledby="voice-title" style={{ borderTop: "1px solid var(--milestill-rule)" }}>
      <Container size="sm" py={{ base: 64, sm: 96 }}>
        <Stack gap="lg">
          <div>
            <Eyebrow>Your coach</Eyebrow>
            <Title id="voice-title" order={2} fz={{ base: 32, sm: 44 }} fw={800} lh={1.05}>
              Plain notes, from someone who has been there.
            </Title>
          </div>
          <Text size="lg" lh={1.6}>
            Your coach reads the whole picture: the week, the runs, how they felt. The advice is short, and it names the next useful
            step. Nothing is hyped, and a hard week is never a failure.
          </Text>
          <CoachNote context="After a hard run">
            Logged. That one took something out of you. Hills on tired legs will. Thursday is easy.
          </CoachNote>
        </Stack>
      </Container>
    </section>
  );
}
