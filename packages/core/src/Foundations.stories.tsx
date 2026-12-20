import type { Meta, StoryObj } from "@storybook/react-vite";
import { Badge, Button, Group, Stack, Text, Title, Anchor } from "@mantine/core";
import { brand, shades } from "./tokens";
import { Num } from "./components/Num/Num";

// Brand demonstration (NFR-007): the colour roles, type, and the standard interactive and status colours.
function Swatch({ label, value, text = "#12161A" }: { label: string; value: string; text?: string }) {
  return (
    <Stack gap={4} w={150}>
      <div style={{ background: value, color: text, height: 48, borderRadius: 4, border: "1px solid #D9DDDE", display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 700 }}>
        Aa
      </div>
      <Text size="sm" fw={600}>{label}</Text>
      <Text size="xs" c="dimmed">{value}</Text>
    </Stack>
  );
}

function Foundations() {
  return (
    <Stack gap="xl">
      <Stack gap="xs">
        <Text size="xs" tt="uppercase" fw={600} c="dimmed">Brand layer</Text>
        <Group gap="md" align="flex-start">
          <Swatch label="Ink (base)" value={brand.ink} text="#FFFFFF" />
          <Swatch label="Lilac (spark on ink)" value={brand.lilac} />
          <Swatch label="Violet (on white)" value={brand.violet} text="#FFFFFF" />
          <Swatch label="Lime (boom)" value={brand.lime} />
          <Swatch label="Note tint" value={brand.note} />
        </Group>
      </Stack>

      <Stack gap="xs">
        <Text size="xs" tt="uppercase" fw={600} c="dimmed">Function layer: interaction</Text>
        <Group>
          <Button>Save run</Button>
          <Button variant="outline">Cancel</Button>
          <Anchor href="#">Reconnect Garmin</Anchor>
        </Group>
      </Stack>

      <Stack gap="xs">
        <Text size="xs" tt="uppercase" fw={600} c="dimmed">Function layer: status</Text>
        <Group>
          <Badge color="success">Logged</Badge>
          <Badge color="warning">Key expires soon</Badge>
          <Badge color="error">Couldn't save</Badge>
          <Badge color="info">No plan yet</Badge>
        </Group>
      </Stack>

      <Stack gap="xs">
        <Text size="xs" tt="uppercase" fw={600} c="dimmed">Type: Manrope, numbers tabular</Text>
        <Title order={1} fw={800}>We keep track.</Title>
        <Title order={2} fw={700}>Tuesday run</Title>
        <Num size="xl">8.0 km · 47:10 · 62 km</Num>
        <Text>Logged. That one took something out of you. Hills on tired legs will. Thursday is easy.</Text>
      </Stack>

      <Stack gap="xs">
        <Text size="xs" tt="uppercase" fw={600} c="dimmed">Interactive blue shades (Mantine ramp, base at shade 6)</Text>
        <Group gap={0}>
          {shades.interactive.map((c, i) => (
            <div key={i} style={{ background: c, width: 56, height: 32, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 11, color: i < 5 ? "#12161A" : "#FFFFFF" }}>
              {i}
            </div>
          ))}
        </Group>
      </Stack>
    </Stack>
  );
}

const meta = {
  title: "Brand/Foundations",
  component: Foundations,
} satisfies Meta<typeof Foundations>;

export default meta;
export const Overview: StoryObj<typeof meta> = {};
