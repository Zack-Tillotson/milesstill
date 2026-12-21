import { useState } from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { HeartRateZonePicker } from "./HeartRateZonePicker";

const meta = {
  title: "Core/Components/HeartRateZonePicker",
  component: HeartRateZonePicker,
  args: {
    value: 3,
    onChange: () => undefined,
  },
} satisfies Meta<typeof HeartRateZonePicker>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const NothingChosen: Story = {
  args: { value: null },
};

export const WithError: Story = {
  args: { value: null, error: "Choose the zone you mostly ran in." },
};

export const CustomLabel: Story = {
  args: { label: "Zone for the tempo block", value: 4 },
};

function Controlled({ initial }: { initial: 1 | 2 | 3 | 4 | 5 | null }) {
  const [zone, setZone] = useState(initial);
  return <HeartRateZonePicker value={zone} onChange={setZone} />;
}

// Tab to the zones, then use the arrow keys.
export const Interactive: Story = {
  render: () => <Controlled initial={null} />,
};
