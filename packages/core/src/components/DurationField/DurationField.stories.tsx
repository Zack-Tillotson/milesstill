import { useState } from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { DurationField } from "./DurationField";

const meta = {
  title: "Core/Components/DurationField",
  component: DurationField,
  args: {
    label: "Time",
    value: 2830,
    onChange: () => undefined,
  },
} satisfies Meta<typeof DurationField>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const LongRun: Story = {
  args: { label: "Moving time", value: 5587, description: "Hours, minutes and seconds." },
};

export const Empty: Story = {
  args: { value: null },
};

export const Required: Story = {
  args: { value: null, required: true },
};

export const WithError: Story = {
  args: { error: "Enter the time you ran." },
};

// Type a time and leave the field. Type something that is not a time, such as 5:99, and the field says what is wrong without saving.
function Controlled({ initial }: { initial: number | null }) {
  const [seconds, setSeconds] = useState<number | null>(initial);
  return <DurationField label="Time" value={seconds} onChange={setSeconds} description={`Stored: ${seconds ?? "nothing"} s`} />;
}

export const Interactive: Story = {
  render: () => <Controlled initial={2830} />,
};
