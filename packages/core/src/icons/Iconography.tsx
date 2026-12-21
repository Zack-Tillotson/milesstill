import { Group, Paper, Stack, Text, Title } from "@mantine/core";
import type { ComponentType } from "react";
import { icons, type IconName } from "./index";
import { brand } from "../tokens";

// The iconography page. Kept out of the stories file so tests can import it without Storybook.
// Each icon is grouped by what it means, and shows its name in code.
const groups: { title: string; note: string; names: IconName[] }[] = [
  { title: "Training", note: "What an athlete records about a run.", names: ["run", "distance", "time", "heartRate", "zone", "elevation", "feeling"] },
  { title: "Plans and schedule", note: "The week, the plan, and progress against it.", names: ["week", "plannedRun", "plan", "missedRun", "template", "log", "progress"] },
  { title: "People and coaching", note: "Athletes, coaches, and the messages between them.", names: ["coach", "athlete", "athletes", "invite", "message", "comment", "notification", "encourage"] },
  { title: "Race Day", note: "Race events and what followers see.", names: ["race", "raceFinish", "milestone", "location", "checkIn", "shareLink"] },
  { title: "Devices and sync", note: "The Garmin import.", names: ["garmin", "sync", "connect", "key"] },
  { title: "Actions", note: "What the user can do to something.", names: ["add", "edit", "remove", "done", "close", "search", "filter", "more", "back", "forward", "expand", "download", "settings", "signOut", "show", "hide", "undo"] },
  { title: "Status", note: "The four status colours, each with its icon (D-025).", names: ["success", "warning", "error", "info"] },
  { title: "Appearance and sign-in", note: "Theme switching and Google sign-in.", names: ["lightMode", "darkMode", "googleSignIn"] },
];

type IconProps = { size?: number; weight?: "duotone"; color?: string };

const statusColour: Partial<Record<IconName, string>> = {
  success: "var(--mantine-color-success-6)",
  warning: "var(--mantine-color-warning-6)",
  error: "var(--mantine-color-error-6)",
  info: "var(--mantine-color-info-6)",
};

function IconCard({ name, colour }: { name: IconName; colour?: string }) {
  const Icon = icons[name] as ComponentType<IconProps>;
  return (
    <Paper withBorder p="sm" w={132} style={{ textAlign: "center" }}>
      <Stack gap={6} align="center">
        <Icon size={32} weight="duotone" color={colour ?? brand.ink} />
        <Text size="sm" fw={600}>{name}</Text>
        <Text size="xs" c="dimmed" ff="monospace">icons.{name}</Text>
      </Stack>
    </Paper>
  );
}

export function Iconography() {
  const onInk = ["run", "plan", "garmin"] as IconName[];
  const MilestoneIcon = icons.milestone as ComponentType<IconProps>;
  return (
    <Stack gap="xl" p="md">
      <Stack gap={4}>
        <Title order={2}>Iconography</Title>
        <Text c="dimmed" maw={720}>
          One duotone set (Phosphor). Icons are drawn from one map, <code>icons</code> in <code>packages/core/src/icons</code>. Start with these, and update them as the product grows.
        </Text>
      </Stack>

      {groups.map((g) => (
        <Stack key={g.title} gap="xs">
          <Title order={3}>{g.title}</Title>
          <Text size="sm" c="dimmed">{g.note}</Text>
          <Group gap="sm">
            {g.names.map((n) => (
              <IconCard key={n} name={n} colour={statusColour[n]} />
            ))}
          </Group>
        </Stack>
      ))}

      <Stack gap="xs">
        <Title order={3}>Colour roles</Title>
        <Text size="sm" c="dimmed">
          Each context uses one colour. The duotone tint comes from the same colour, so no icon needs two colours (identity.md, section 4).
        </Text>
        <Group gap="sm">
          <Paper p="md" style={{ background: brand.ink, borderRadius: 4 }}>
            <Group gap="sm">
              {onInk.map((n) => {
                const Icon = icons[n] as ComponentType<IconProps>;
                return <Icon key={n} size={28} weight="duotone" color={brand.lilac} />;
              })}
              <MilestoneIcon size={28} weight="duotone" color={brand.lime} />
            </Group>
            <Text size="xs" c="white" mt={6}>On ink: lilac, and lime for a milestone only.</Text>
          </Paper>
          <Paper p="md" withBorder>
            <Group gap="sm">
              {onInk.map((n) => {
                const Icon = icons[n] as ComponentType<IconProps>;
                return <Icon key={n} size={28} weight="duotone" color={brand.violet} />;
              })}
            </Group>
            <Text size="xs" c="dimmed" mt={6}>On white: violet.</Text>
          </Paper>
        </Group>
      </Stack>
    </Stack>
  );
}
