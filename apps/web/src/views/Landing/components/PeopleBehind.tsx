import { Container, SimpleGrid, Stack, Text, Title } from "@mantine/core";
import { icons } from "@milestill/core";
import { Eyebrow } from "./Eyebrow";

// Followers (D-009): encouragement comes from people, not from the app.
export function PeopleBehind() {
  const Icon = icons.encourage;
  return (
    <section aria-labelledby="people-title" style={{ borderTop: "1px solid var(--milestill-rule)" }}>
      <Container size="lg" py={{ base: 64, sm: 96 }}>
        <SimpleGrid cols={{ base: 1, sm: 2 }} spacing="xl" verticalSpacing="xl">
          <Stack gap="md">
            <Icon size={32} weight="duotone" color="var(--milestill-violet)" aria-hidden="true" />
            <Eyebrow>The people behind you</Eyebrow>
            <Title id="people-title" order={2} fz={{ base: 32, sm: 44 }} fw={800} lh={1.05}>
              Support keeps the plan going.
            </Title>
          </Stack>
          <Stack gap="md" justify="center">
            <Text size="lg" lh={1.6}>
              Share a race page, and the people who know you can follow it on the day. They can read your check-ins and leave a
              word of encouragement, with their name on it.
            </Text>
            <Text lh={1.6} c="dimmed">
              Often it is that support, more than any single session, that gets an athlete to the start line and through to the finish.
            </Text>
          </Stack>
        </SimpleGrid>
      </Container>
    </section>
  );
}
