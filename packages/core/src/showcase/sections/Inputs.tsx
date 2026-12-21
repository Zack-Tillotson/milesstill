import { Checkbox, Chip, FileInput, Group, NumberInput, PasswordInput, Radio, Rating, SegmentedControl, Select, Slider, Stack, Switch, Text, TextInput, Textarea } from "@mantine/core";
import { brandIcon } from "../../icons/brandIcon";
import { Envelope as PhEnvelope, Lock as PhLock, MagnifyingGlass as PhMagnifyingGlass } from "@phosphor-icons/react";
const Envelope = brandIcon(PhEnvelope);
const Lock = brandIcon(PhLock);
const MagnifyingGlass = brandIcon(PhMagnifyingGlass);
import { Example, Section } from "../Section";

export function Inputs() {
  return (
    <Section
      id="inputs"
      title="4. Form inputs"
      intro="Every input has a label, an optional description, and an error. They look and behave alike, so learning one teaches you the rest."
      terms={["label", "description", "error", "required", "placeholder", "leftSection", "defaultValue", "value / onChange"]}
    >
      <Example label="TextInput: label, description, required, leftSection">
        <Stack gap="sm" maw={420}>
          <TextInput label="Name" placeholder="Your name" description="Shown next to your comment." required />
          <TextInput label="Email" placeholder="you@example.com" leftSection={<Envelope size={18} />} />
          <TextInput label="Search" placeholder="Find a run" leftSection={<MagnifyingGlass size={18} />} />
        </Stack>
      </Example>

      <Example label="States: error, disabled">
        <Stack gap="sm" maw={420}>
          <TextInput label="Distance" defaultValue="abc" error="Enter a number, like 8.0" />
          <TextInput label="Locked" defaultValue="Read only" disabled />
        </Stack>
      </Example>

      <Example label="NumberInput, PasswordInput, Textarea (autosize)">
        <Stack gap="sm" maw={420}>
          <NumberInput label="Distance (km)" defaultValue={8} min={0} max={200} decimalScale={1} step={0.5} />
          <PasswordInput label="Key" placeholder="Paste your Garmin key" leftSection={<Lock size={18} />} />
          <Textarea label="Comment" placeholder="How did it feel?" autosize minRows={2} />
        </Stack>
      </Example>

      <Example label='Select: data={["..."]}, with searchable'>
        <Group maw={520} grow align="flex-start">
          <Select label="Unit" data={["Kilometres", "Miles"]} defaultValue="Kilometres" />
          <Select label="Zone" data={["1", "2", "3", "4", "5"]} searchable placeholder="Pick a zone" />
        </Group>
      </Example>

      <Example label="Checkbox, Radio.Group, Switch">
        <Group align="flex-start" gap="xl">
          <Stack gap="xs">
            <Checkbox label="Hide this comment" defaultChecked />
            <Checkbox label="Notify me" />
            <Checkbox label="Disabled" disabled />
          </Stack>
          <Radio.Group label="Distance unit" defaultValue="km">
            <Stack gap="xs" mt="xs">
              <Radio value="km" label="Kilometres" />
              <Radio value="mi" label="Miles" />
            </Stack>
          </Radio.Group>
          <Stack gap="xs">
            <Switch label="Allow comments" defaultChecked />
            <Switch label="Garmin import" />
          </Stack>
        </Group>
      </Example>

      <Example label="SegmentedControl: a set of exclusive options, like tabs for a value">
        <SegmentedControl data={["Day", "Week", "Month"]} defaultValue="Week" />
      </Example>

      <Example label="Slider and Rating">
        <Stack gap="md" maw={420}>
          <Text size="sm">How it felt, 1 to 10</Text>
          <Slider min={1} max={10} defaultValue={5} marks={[{ value: 1, label: "1" }, { value: 5, label: "5" }, { value: 10, label: "10" }]} />
          <Rating defaultValue={3} />
        </Stack>
      </Example>

      <Example label="Chip.Group: pick from a short list">
        <Chip.Group multiple defaultValue={["easy"]}>
          <Group>
            <Chip value="easy">Easy</Chip>
            <Chip value="tempo">Tempo</Chip>
            <Chip value="long">Long</Chip>
          </Group>
        </Chip.Group>
      </Example>

      <Example label="FileInput">
        <FileInput label="Activity file" placeholder="Choose a file" maw={420} />
      </Example>
    </Section>
  );
}
