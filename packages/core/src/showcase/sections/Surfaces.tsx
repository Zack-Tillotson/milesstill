import { Badge, Button, Card, Divider, Fieldset, Group, Paper, Stack, Text, TextInput } from "@mantine/core";
import { Example, Section } from "../Section";

export function Surfaces() {
  return (
    <Section
      id="surfaces"
      title="5. Cards and surfaces"
      intro="Paper is a plain surface. Card is a Paper with built-in padding and sections, so it suits a self-contained thing, like one run or one race."
      terms={["Paper", "Card", "withBorder", "shadow", "padding", "radius", "Card.Section"]}
    >
      <Example label='Paper: shadow="xs | sm | md", withBorder, p (padding)'>
        <Group align="stretch">
          <Paper withBorder p="md" w={180}><Text size="sm">withBorder</Text></Paper>
          <Paper shadow="sm" p="md" w={180}><Text size="sm">shadow="sm"</Text></Paper>
          <Paper bg="gray.1" p="md" radius="md" w={180}><Text size="sm">bg + radius</Text></Paper>
        </Group>
      </Example>

      <Example label="Card with Card.Section: a section runs edge to edge, ignoring the card's padding">
        <Card withBorder padding="lg" radius="md" maw={380}>
          <Card.Section withBorder inheritPadding py="xs">
            <Group justify="space-between">
              <Text fw={700}>Tuesday run</Text>
              <Badge color="success" variant="light">Logged</Badge>
            </Group>
          </Card.Section>
          <Stack gap={4} mt="md">
            <Text size="sm" c="dimmed">Tue 22 Dec</Text>
            <Text size="lg" fw={700} style={{ fontVariantNumeric: "tabular-nums" }}>8.0 km · 47:10</Text>
            <Text size="sm">Zone 2. Felt 5 of 10.</Text>
          </Stack>
          <Button fullWidth mt="md" variant="light">View run</Button>
        </Card>
      </Example>

      <Example label="Divider (with a label) and Fieldset (groups related inputs under a legend)">
        <Stack gap="md" maw={420}>
          <Divider label="This week" labelPosition="center" />
          <Fieldset legend="Race details">
            <Stack gap="sm">
              <TextInput label="Race name" defaultValue="Ridge 50" />
              <TextInput label="Date" defaultValue="2027-06-12" />
            </Stack>
          </Fieldset>
        </Stack>
      </Example>
    </Section>
  );
}
