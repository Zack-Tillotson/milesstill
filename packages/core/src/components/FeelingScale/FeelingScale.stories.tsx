import { useState } from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { FeelingScale } from "./FeelingScale";

const meta = {
  title: "Core/Components/FeelingScale",
  component: FeelingScale,
  args: {
    value: 6,
    onChange: () => undefined,
  },
} satisfies Meta<typeof FeelingScale>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const NothingChosen: Story = {
  args: { value: null },
};

export const Easy: Story = {
  args: { value: 1 },
};

export const Hard: Story = {
  args: { value: 10 },
};

export const WithError: Story = {
  args: { value: null, error: "Choose how the run felt." },
};

export const CustomLabel: Story = {
  args: { label: "How did the long run feel?", value: 4 },
};

function Controlled({ initial }: { initial: number | null }) {
  const [value, setValue] = useState<number | null>(initial);
  return <FeelingScale value={value} onChange={setValue} />;
}

// Tab to the scale, then use the arrow keys.
export const Interactive: Story = {
  render: () => <Controlled initial={null} />,
};
