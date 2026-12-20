import { Anchor, Blockquote, Code, Group, Highlight, Kbd, List, Mark, Stack, Text, Title } from "@mantine/core";
import { Num } from "../../components/Num/Num";
import { Example, Section } from "../Section";

export function Typography() {
  return (
    <Section
      id="typography"
      title="2. Typography"
      intro="Title is for headings, Text is for everything else. Both take style props (c, fw, fz) so you rarely need custom CSS."
      terms={["Title order", "Text size", "fw", "fz", "c", "ta", "tt", "lh", "truncate"]}
    >
      <Example label="Title order={1..6}: order picks the HTML heading level and the default size">
        <Stack gap="xs">
          <Title order={1}>Order 1: We keep track</Title>
          <Title order={2}>Order 2: Tuesday run</Title>
          <Title order={3}>Order 3: This week</Title>
          <Title order={4}>Order 4: Heart-rate zone</Title>
          <Title order={5}>Order 5: Notes</Title>
          <Title order={6}>Order 6: Caption</Title>
        </Stack>
      </Example>

      <Example label='Text size="xs | sm | md | lg | xl"'>
        <Stack gap={4}>
          {(["xs", "sm", "md", "lg", "xl"] as const).map((s) => (
            <Text key={s} size={s}>
              {s}: Logged. That one took something out of you.
            </Text>
          ))}
        </Stack>
      </Example>

      <Example label="fw (font weight), fs (italic), td (underline), tt (transform), ta (align)">
        <Stack gap={4}>
          <Text fw={400}>fw 400: regular</Text>
          <Text fw={500}>fw 500: medium</Text>
          <Text fw={700}>fw 700: bold</Text>
          <Text fw={800}>fw 800: extrabold (display)</Text>
          <Text fs="italic">fs italic</Text>
          <Text td="underline">td underline</Text>
          <Text tt="uppercase" size="sm">tt uppercase</Text>
          <Text ta="right">ta right</Text>
        </Stack>
      </Example>

      <Example label='c (colour): "dimmed" or a theme colour; truncate cuts long text with an ellipsis'>
        <Stack gap={4} maw={420}>
          <Text>Default text colour</Text>
          <Text c="dimmed">c="dimmed": secondary text</Text>
          <Text c="interactive">c="interactive"</Text>
          <Text c="error">c="error"</Text>
          <Text truncate>truncate: Back-to-back long runs teach your legs to run tired, so keep both easy this week.</Text>
        </Stack>
      </Example>

      <Example label="Numbers: use Num so times and distances line up (tabular figures)">
        <Group gap="xl">
          <Stack gap={0}>
            <Num size="xl">47:10</Num>
            <Num size="xl">9:05</Num>
            <Num size="xl">1:02:44</Num>
          </Stack>
          <Text size="sm" c="dimmed" maw={320}>
            Manrope's digits are different widths by default. Num switches on tabular figures, so a column of times stays aligned.
          </Text>
        </Group>
      </Example>

      <Example label="Highlight, Mark, Code, Kbd, Anchor">
        <Stack gap="xs">
          <Highlight highlight={["long runs", "easy"]}>Back-to-back long runs teach your legs to run tired. Keep both easy.</Highlight>
          <Text>
            A <Mark>marked</Mark> phrase, some <Code>inline code</Code>, a shortcut <Kbd>Cmd</Kbd> + <Kbd>K</Kbd>, and a <Anchor href="#typography">link</Anchor>.
          </Text>
        </Stack>
      </Example>

      <Example label="Blockquote, List">
        <Group align="flex-start" gap="xl">
          <Blockquote cite="Your coach" color="interactive" maw={420}>
            Why this week: back-to-back long runs teach your legs to run tired.
          </Blockquote>
          <Stack gap="md">
            <List>
              <List.Item>Plan</List.Item>
              <List.Item>Log</List.Item>
              <List.Item>Adjust</List.Item>
            </List>
            <List type="ordered">
              <List.Item>Warm up</List.Item>
              <List.Item>Run easy</List.Item>
              <List.Item>Cool down</List.Item>
            </List>
          </Stack>
        </Group>
      </Example>
    </Section>
  );
}
