import { Badge, Container, Group, Stack, Text, Title } from "@mantine/core";
import { appRoutes, publicRoutes } from "../../navigation/routes";

// Stands in for a page until its feature is built. It states what the page is for and the
// requirements it delivers, so the page's owner knows what to build and nothing is left blank.
// A feature replaces this view with its own under src/views/<Name>/<Name>View.tsx.
export function PlaceholderView({ routeId }: { routeId: string }) {
  const app = appRoutes.find((r) => r.id === routeId);
  const route = app ?? publicRoutes.find((r) => r.id === routeId);
  if (!route) throw new Error(`No route "${routeId}" in the registry.`);
  const phase = app?.phase;
  return (
    <Container size="sm" py="xl">
      <Stack gap="md">
        <Group gap="sm">
          {phase === "deferred" ? <Badge variant="light" color="gray">Deferred</Badge> : phase ? <Badge variant="light" color="gray">Phase {phase}</Badge> : null}
          <Badge variant="outline" color="gray">{route.path}</Badge>
        </Group>
        <Title order={1} fw={700}>{route.label}</Title>
        <Text c="dimmed">{route.summary}</Text>
        {route.requirements.length > 0 ? (
          <Text size="sm" c="dimmed">Requirements: {route.requirements.join(", ")}</Text>
        ) : null}
      </Stack>
    </Container>
  );
}
