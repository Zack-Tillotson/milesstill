import { Button, Container, Stack, Text, Title } from "@mantine/core";
import { CoachNote } from "@milestill/core";

// A first view to prove the stack: theme, fonts, a standard interactive button, and the coach's note.
export function HomeView() {
  return (
    <Container size="sm" py="xl">
      <Stack gap="lg">
        <Title order={1} fw={800}>
          We keep track. You keep going.
        </Title>
        <Text c="dimmed">Miles Still is for the ordinary miles, and how they felt.</Text>
        <div>
          <Button>Start your log</Button>
        </div>
        <CoachNote context="Week 3">
          Why this week: back-to-back long runs teach your legs to run tired. Keep both easy.
        </CoachNote>
      </Stack>
    </Container>
  );
}
