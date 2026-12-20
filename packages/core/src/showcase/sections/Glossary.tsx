import { Anchor, Code, Table, Text } from "@mantine/core";
import { Section } from "../Section";

const terms: { term: string; meaning: string; example: string }[] = [
  { term: "variant", meaning: "The visual style of a component: how filled, outlined, or subtle it looks. Each component lists its own variants.", example: 'variant="outline"' },
  { term: "size", meaning: "A step on the size scale: xs, sm, md, lg, xl. Controls height, font size, and padding together.", example: 'size="lg"' },
  { term: "color", meaning: "The name of a colour in the theme, not a hex value. Here: interactive, success, warning, error, info, plus Mantine's built-in grays and reds.", example: 'color="success"' },
  { term: "shade", meaning: "Every theme colour has ten shades, numbered 0 (lightest) to 9 (darkest). The primary shade is the one used by default: 6 in light mode, 4 in dark.", example: "interactive.6" },
  { term: "radius", meaning: "How round the corners are, from the theme's radius scale (xs to xl), or a number.", example: 'radius="md"' },
  { term: "style props", meaning: "Short props available on every component for common CSS: m and p for margin and padding (mt, px, and so on), c for text colour, bg for background, w and h for width and height, fw for font weight, fz for font size.", example: 'mt="md" c="dimmed" fw={700}' },
  { term: "section", meaning: "A slot at the start or end of a component, for an icon or a control. Written leftSection and rightSection.", example: "leftSection={<Plus />}" },
  { term: "compound component", meaning: "A component made of named parts, written with a dot: Card.Section, Tabs.Tab, Table.Td, Accordion.Item.", example: "<Tabs.Tab value=\"log\" />" },
  { term: "Stack and Group", meaning: "The two layout workhorses. Stack lays children out vertically, Group lays them out horizontally. Both take gap for spacing.", example: 'gap="md"' },
  { term: "controlled vs uncontrolled", meaning: "Uncontrolled inputs keep their own value (defaultValue). Controlled inputs take value and onChange, so your code owns the state.", example: "value={x} onChange={setX}" },
  { term: "polymorphic (component prop)", meaning: "Render a component as another element or component, for example a Button that is really a link.", example: 'component="a" href="/log"' },
  { term: "Styles API", meaning: "Every component exposes named inner parts, so you can style one part (the label, the input) with classNames or styles.", example: "styles={{ label: { fontWeight: 700 } }}" },
  { term: "theme", meaning: "One object, built with createTheme and given to MantineProvider, that sets the colours, fonts, radius, and defaults for every component. This app's theme is in packages/core/src/theme.ts.", example: "createTheme({ ... })" },
];

export function Glossary() {
  return (
    <Section
      id="glossary"
      title="Start here: Mantine's vocabulary"
      intro="Most of Mantine is a small set of ideas repeated across components. Learn these thirteen terms and the rest of the page reads easily."
      terms={["variant", "size", "color", "radius", "leftSection"]}
    >
      <Table verticalSpacing="sm" withTableBorder>
        <Table.Thead>
          <Table.Tr>
            <Table.Th w={190}>Term</Table.Th>
            <Table.Th>What it means</Table.Th>
            <Table.Th w={290}>Looks like</Table.Th>
          </Table.Tr>
        </Table.Thead>
        <Table.Tbody>
          {terms.map((t) => (
            <Table.Tr key={t.term}>
              <Table.Td>
                <Text fw={700}>{t.term}</Text>
              </Table.Td>
              <Table.Td>{t.meaning}</Table.Td>
              <Table.Td>
                <Code>{t.example}</Code>
              </Table.Td>
            </Table.Tr>
          ))}
        </Table.Tbody>
      </Table>
      <Text size="sm" c="dimmed">
        Full reference: <Anchor href="https://mantine.dev" target="_blank" rel="noreferrer">mantine.dev</Anchor>. Each component page lists every prop and its Styles API parts.
      </Text>
    </Section>
  );
}
