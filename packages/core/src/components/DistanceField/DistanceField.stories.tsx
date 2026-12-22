import { useState } from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { Stack, Text } from "@mantine/core";
import { DistanceField } from "./DistanceField";
import type { DistanceUnit } from "../../utils/format";

const meta = {
  title: "Core/Components/DistanceField",
  component: DistanceField,
  args: {
    label: "Distance",
    value: 8000,
    unit: "km",
    onChange: () => undefined,
  },
} satisfies Meta<typeof DistanceField>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const Miles: Story = {
  args: { unit: "mi", value: 8046.72 },
};

export const Empty: Story = {
  args: { value: null },
};

export const Required: Story = {
  args: { required: true, description: "The distance you ran, not the plan." },
};

export const WithError: Story = {
  args: { error: "Enter a distance above zero.", value: 0 },
};

// Type in one unit and the stored value follows. The readout shows the metres that are stored.
function Converting({ initial, unit }: { initial: number | null; unit: DistanceUnit }) {
  const [metres, setMetres] = useState<number | null>(initial);
  return (
    <Stack gap="xs" maw={320}>
      <DistanceField label="Distance" value={metres} onChange={setMetres} unit={unit} />
      <Text size="sm" c="dimmed">
        Stored: {metres === null ? "nothing yet" : `${Math.round(metres)} m`}
      </Text>
    </Stack>
  );
}

export const Interactive: Story = {
  render: () => <Converting initial={8000} unit="km" />,
};

export const InteractiveMiles: Story = {
  render: () => <Converting initial={8046.72} unit="mi" />,
};
