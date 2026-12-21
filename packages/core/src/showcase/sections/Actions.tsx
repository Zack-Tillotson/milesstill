import { ActionIcon, Anchor, Box, Button, Group, Stack } from "@mantine/core";
import { brandIcon } from "../../icons/brandIcon";
import { ArrowRight as PhArrowRight, DownloadSimple as PhDownloadSimple, Gear as PhGear, Heart as PhHeart, Plus as PhPlus, Trash as PhTrash } from "@phosphor-icons/react";
const ArrowRight = brandIcon(PhArrowRight);
const DownloadSimple = brandIcon(PhDownloadSimple);
const Gear = brandIcon(PhGear);
const Heart = brandIcon(PhHeart);
const Plus = brandIcon(PhPlus);
const Trash = brandIcon(PhTrash);
import { Example, Section } from "../Section";

const variants = ["filled", "light", "outline", "subtle", "transparent", "default", "white", "gradient"] as const;
const sizes = ["xs", "sm", "md", "lg", "xl"] as const;
const colors = ["interactive", "success", "warning", "error", "info", "gray"] as const;

export function Actions() {
  return (
    <Section
      id="actions"
      title="1. Buttons and actions"
      intro="The first thing every screen needs. Button is the main call to action, ActionIcon is a button that is only an icon, and Anchor is a link."
      terms={["variant", "size", "color", "radius", "loading", "leftSection", "fullWidth"]}
    >
      <Example label='variant="filled | light | outline | subtle | transparent | default | white | gradient"'>
        <Group>
          {variants.map((v) => (
            <Button key={v} variant={v === "white" ? "filled" : v}>
              {v}
            </Button>
          ))}
        </Group>
        <Box p="md" style={{ background: "#12161A", borderRadius: 4 }}>
          <Group>
            <Button variant="white" c="dark">white (for dark backgrounds)</Button>
            <Button variant="transparent" c="white">transparent</Button>
          </Group>
        </Box>
      </Example>

      <Example label='size="xs | sm | md | lg | xl"'>
        <Group align="center">
          {sizes.map((s) => (
            <Button key={s} size={s}>
              {s}
            </Button>
          ))}
        </Group>
      </Example>

      <Example label='color="interactive | success | warning | error | info | gray" (a theme colour name)'>
        <Group>
          {colors.map((c) => (
            <Button key={c} color={c}>
              {c}
            </Button>
          ))}
        </Group>
        <Group>
          {colors.map((c) => (
            <Button key={c} color={c} variant="light">
              {c}
            </Button>
          ))}
        </Group>
      </Example>

      <Example label='radius="xs | sm | md | xl"'>
        <Group>
          <Button radius="xs">xs</Button>
          <Button radius="md">md</Button>
          <Button radius="xl">xl (pill)</Button>
        </Group>
      </Example>

      <Example label="leftSection, rightSection, loading, disabled">
        <Group>
          <Button leftSection={<Plus size={18} />}>Log a run</Button>
          <Button variant="outline" rightSection={<ArrowRight size={18} />}>Next week</Button>
          <Button variant="light" color="error" leftSection={<Trash size={18} />}>Delete</Button>
          <Button loading>Saving</Button>
          <Button disabled>Disabled</Button>
        </Group>
      </Example>

      <Example label="fullWidth">
        <Box maw={360}>
          <Button fullWidth>Save run</Button>
        </Box>
      </Example>

      <Example label="Button.Group">
        <Button.Group>
          <Button variant="default">Day</Button>
          <Button variant="default">Week</Button>
          <Button variant="default">Month</Button>
        </Button.Group>
      </Example>

      <Example label='ActionIcon: variant and size, an icon-only button. Always give it an aria-label.'>
        <Group>
          <ActionIcon aria-label="Add"><Plus size={18} /></ActionIcon>
          <ActionIcon variant="light" aria-label="Settings"><Gear size={18} /></ActionIcon>
          <ActionIcon variant="outline" aria-label="Download"><DownloadSimple size={18} /></ActionIcon>
          <ActionIcon variant="subtle" color="error" aria-label="Like"><Heart size={18} /></ActionIcon>
          <ActionIcon size="xl" radius="xl" aria-label="Add, large"><Plus size={24} /></ActionIcon>
        </Group>
      </Example>

      <Example label='component="a": a Button that is really a link; Anchor for inline links'>
        <Stack gap="xs" align="flex-start">
          <Button component="a" href="#actions" variant="outline">A link that looks like a button</Button>
          <Anchor href="#actions">An inline Anchor link</Anchor>
        </Stack>
      </Example>
    </Section>
  );
}
