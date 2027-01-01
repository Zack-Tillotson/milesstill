import { Accordion, Avatar, Group, Indicator, Spoiler, Stack, Table, Text, ThemeIcon, Timeline } from "@mantine/core";
import { brandIcon } from "../../icons/brandIcon";
import { Flag as PhFlag, Mountains as PhMountains, Timer as PhTimer } from "@phosphor-icons/react";
const Flag = brandIcon(PhFlag);
const Mountains = brandIcon(PhMountains);
const Timer = brandIcon(PhTimer);
import { Example, Section } from "../Section";

const runs = [
  { day: "Tue", km: "8.0", time: "47:10", zone: 2 },
  { day: "Thu", km: "6.0", time: "36:20", zone: 2 },
  { day: "Sat", km: "28.0", time: "2:41:05", zone: 3 },
];

export function DataDisplay() {
  return (
    <Section
      id="data-display"
      title="8. Data display"
      intro="Ways to show information that is already on screen: Table for rows and columns, Avatar for people, Timeline for history, Accordion for content that expands."
      terms={["Table", "Table.Th", "Table.Td", "striped", "highlightOnHover", "Avatar", "Timeline.Item", "Accordion.Item"]}
    >
      <Example label="Table: Table.Thead, Table.Tbody, Table.Tr, Table.Th, Table.Td. striped, highlightOnHover, withTableBorder">
        <Table striped highlightOnHover withTableBorder maw={520}>
          <Table.Thead>
            <Table.Tr>
              <Table.Th>Day</Table.Th>
              <Table.Th ta="right">Distance (km)</Table.Th>
              <Table.Th ta="right">Time</Table.Th>
              <Table.Th ta="right">Zone</Table.Th>
            </Table.Tr>
          </Table.Thead>
          <Table.Tbody>
            {runs.map((r) => (
              <Table.Tr key={r.day}>
                <Table.Td>{r.day}</Table.Td>
                <Table.Td ta="right" style={{ fontVariantNumeric: "tabular-nums" }}>{r.km}</Table.Td>
                <Table.Td ta="right" style={{ fontVariantNumeric: "tabular-nums" }}>{r.time}</Table.Td>
                <Table.Td ta="right" style={{ fontVariantNumeric: "tabular-nums" }}>{r.zone}</Table.Td>
              </Table.Tr>
            ))}
          </Table.Tbody>
        </Table>
      </Example>

      <Example label='Avatar: size, radius, color, initials. Avatar.Group stacks several. Indicator adds a dot or count.'>
        <Group>
          <Avatar color="interactive">SR</Avatar>
          <Avatar color="success" size="lg">PA</Avatar>
          <Avatar color="info" radius="sm">MM</Avatar>
          <Avatar.Group>
            <Avatar>AB</Avatar>
            <Avatar>CD</Avatar>
            <Avatar>+3</Avatar>
          </Avatar.Group>
          <Indicator label="2" size={18} color="error">
            <Avatar>SR</Avatar>
          </Indicator>
        </Group>
      </Example>

      <Example label='ThemeIcon: an icon in a colored shape. variant and size.'>
        <Group>
          <ThemeIcon size="lg"><Timer size={20} /></ThemeIcon>
          <ThemeIcon size="lg" variant="light" color="success"><Flag size={20} /></ThemeIcon>
          <ThemeIcon size="xl" radius="xl" variant="outline" color="info"><Mountains size={24} /></ThemeIcon>
        </Group>
      </Example>

      <Example label="Timeline: Timeline.Item with a title and a bullet. active sets how many are filled">
        <Timeline active={1} bulletSize={22} lineWidth={2} maw={420}>
          <Timeline.Item title="Plan assigned" bullet={<Flag size={12} />}>
            <Text size="sm" c="dimmed">Mon 21 Dec</Text>
          </Timeline.Item>
          <Timeline.Item title="Run logged">
            <Text size="sm" c="dimmed">Tue 22 Dec</Text>
          </Timeline.Item>
          <Timeline.Item title="Check-in note">
            <Text size="sm" c="dimmed">Not yet</Text>
          </Timeline.Item>
        </Timeline>
      </Example>

      <Example label="Accordion: Accordion.Item, Accordion.Control, Accordion.Panel. multiple lets several stay open">
        <Accordion defaultValue="why" maw={520}>
          <Accordion.Item value="why">
            <Accordion.Control>Why this week</Accordion.Control>
            <Accordion.Panel>Back-to-back long runs teach your legs to run tired. Keep both easy.</Accordion.Panel>
          </Accordion.Item>
          <Accordion.Item value="zones">
            <Accordion.Control>Heart-rate zones</Accordion.Control>
            <Accordion.Panel>Zones follow Garmin's five zones.</Accordion.Panel>
          </Accordion.Item>
        </Accordion>
      </Example>

      <Example label="Spoiler: shows part of long content with a show-more control">
        <Stack maw={420}>
          <Spoiler maxHeight={44} showLabel="Show more" hideLabel="Hide">
            <Text size="sm">
              Back-to-back long runs teach your legs to run tired. Keep both easy. If Saturday goes badly, don't chase it on Sunday. Sunday's job is to be slow, and to keep the week intact.
            </Text>
          </Spoiler>
        </Stack>
      </Example>
    </Section>
  );
}
