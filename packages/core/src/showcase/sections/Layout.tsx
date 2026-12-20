import { Box, Container, Flex, Grid, Group, Paper, SimpleGrid, Space, Stack, Text } from "@mantine/core";
import { Example, Section } from "../Section";

// A small coloured block, so the layout is visible without real content.
function Block({ label, h = 40 }: { label: string; h?: number }) {
  return (
    <Paper withBorder p="xs" h={h} bg="gray.0" style={{ display: "flex", alignItems: "center", justifyContent: "center" }}>
      <Text size="sm" c="dimmed">{label}</Text>
    </Paper>
  );
}

export function Layout() {
  return (
    <Section
      id="layout"
      title="3. Layout"
      intro="Mantine lays things out with a few components, not with custom CSS. Stack and Group do most of the work. Every other example on this page is built from them."
      terms={["Stack", "Group", "gap", "justify", "align", "grow", "wrap", "SimpleGrid cols", "Grid.Col span", "Container size"]}
    >
      <Example label='Stack: children in a column. gap="md"'>
        <Stack gap="md" maw={320}>
          <Block label="one" />
          <Block label="two" />
          <Block label="three" />
        </Stack>
      </Example>

      <Example label='Group: children in a row. justify="space-between", grow, wrap'>
        <Stack gap="sm">
          <Group gap="sm">
            <Block label="a" /><Block label="b" /><Block label="c" />
          </Group>
          <Group justify="space-between">
            <Block label="start" /><Block label="end" />
          </Group>
          <Group grow>
            <Block label="grow" /><Block label="grow" /><Block label="grow" />
          </Group>
        </Stack>
      </Example>

      <Example label='Flex: the full flexbox. direction, justify, align, wrap, gap'>
        <Flex gap="sm" justify="center" align="center" direction="row" wrap="wrap">
          <Block label="1" /><Block label="2" h={72} /><Block label="3" />
        </Flex>
      </Example>

      <Example label="SimpleGrid cols={3}: equal columns. A responsive value works too: cols={{ base: 1, sm: 3 }}">
        <SimpleGrid cols={{ base: 1, sm: 3 }}>
          <Block label="1" /><Block label="2" /><Block label="3" />
          <Block label="4" /><Block label="5" /><Block label="6" />
        </SimpleGrid>
      </Example>

      <Example label="Grid and Grid.Col span: a 12-column grid with columns of different widths">
        <Grid>
          <Grid.Col span={8}><Block label="span 8" /></Grid.Col>
          <Grid.Col span={4}><Block label="span 4" /></Grid.Col>
          <Grid.Col span={4}><Block label="span 4" /></Grid.Col>
          <Grid.Col span={4}><Block label="span 4" /></Grid.Col>
          <Grid.Col span={4}><Block label="span 4" /></Grid.Col>
        </Grid>
      </Example>

      <Example label='Container size="xs | sm | md | lg | xl": centres content with a max width'>
        <Container size="xs" p="md" style={{ border: "1px dashed var(--mantine-color-gray-5)" }}>
          <Text size="sm">A Container with size="xs". Used once per page to set the reading width.</Text>
        </Container>
      </Example>

      <Example label="Box and style props: p, m, bg, c, w, h. Space adds a gap of a given size">
        <Box p="md" bg="gray.1" c="dark" w={320}>
          <Text size="sm">A Box with p="md", bg="gray.1", w={320}.</Text>
          <Space h="md" />
          <Text size="sm" c="dimmed">A Space h="md" sits above this line.</Text>
        </Box>
      </Example>
    </Section>
  );
}
