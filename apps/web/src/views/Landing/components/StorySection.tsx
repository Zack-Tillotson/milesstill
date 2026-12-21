import { Container, Stack, Text, Title } from "@mantine/core";
import { Eyebrow } from "./Eyebrow";

// The story (story.md). Type layout: white, a heavy statement, and plain sentences.
export function StorySection() {
  return (
    <section id="story" aria-labelledby="story-title" style={{ scrollMarginTop: 24 }}>
      <Container size="sm" py={{ base: 64, sm: 96 }}>
        <Stack gap="lg">
          <div>
            <Eyebrow>The story</Eyebrow>
            <Title id="story-title" order={2} fz={{ base: 32, sm: 44 }} fw={800} lh={1.05}>
              Most of running is not the race.
            </Title>
          </div>
          <Text size="lg" lh={1.6}>
            It is the Tuesday eight kilometres in the rain, the long run that goes slower than planned, the week nobody sees.
          </Text>
          <Text size="lg" lh={1.6}>
            Miles Still is for those miles. It keeps a record of what you did and how it felt, honestly, so a hard stretch shows up
            as a stretch, not a failure. The people behind you can see where you are, and cheer you on.
          </Text>
          <Text fz={{ base: 24, sm: 32 }} fw={800} lh={1.15} style={{ color: "var(--milestill-violet)" }}>
            There are miles still to go.
          </Text>
        </Stack>
      </Container>
    </section>
  );
}
