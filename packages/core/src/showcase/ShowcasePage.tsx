import { Anchor, Container, List, Stack, Text, Title } from "@mantine/core";
import { Glossary } from "./sections/Glossary";
import { Actions } from "./sections/Actions";
import { Typography } from "./sections/Typography";
import { Layout } from "./sections/Layout";
import { Inputs } from "./sections/Inputs";
import { Surfaces } from "./sections/Surfaces";
import { Feedback } from "./sections/Feedback";
import { Navigation } from "./sections/Navigation";
import { DataDisplay } from "./sections/DataDisplay";
import { Overlays } from "./sections/Overlays";

// Ordered by how often a screen needs each group, so the most used components come first.
const sections = [
  { id: "glossary", title: "Start here: Mantine's vocabulary" },
  { id: "actions", title: "1. Buttons and actions" },
  { id: "typography", title: "2. Typography" },
  { id: "layout", title: "3. Layout" },
  { id: "inputs", title: "4. Form inputs" },
  { id: "surfaces", title: "5. Cards and surfaces" },
  { id: "feedback", title: "6. Feedback and status" },
  { id: "navigation", title: "7. Navigation" },
  { id: "data-display", title: "8. Data display" },
  { id: "overlays", title: "9. Overlays" },
];

export function ShowcasePage() {
  return (
    <Container size="lg" py="xl">
      <Stack gap="md">
        <Title order={1}>Component library</Title>
        <Text c="dimmed" maw={720}>
          The Mantine components this app is built from, sorted by how often a screen needs them. Each section lists its key terms. Read the glossary first, then skim the rest.
        </Text>
        <nav aria-label="Contents">
          <List spacing={4} size="sm">
            {sections.map((s) => (
              <List.Item key={s.id}>
                <Anchor href={`#${s.id}`}>{s.title}</Anchor>
              </List.Item>
            ))}
          </List>
        </nav>
      </Stack>
      <Glossary />
      <Actions />
      <Typography />
      <Layout />
      <Inputs />
      <Surfaces />
      <Feedback />
      <Navigation />
      <DataDisplay />
      <Overlays />
    </Container>
  );
}
