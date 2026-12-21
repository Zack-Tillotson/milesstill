import { useState } from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { Box } from "@mantine/core";
import { WeekStrip, type WeekDay } from "./WeekStrip";

const week: WeekDay[] = [
  { date: "2026-12-14", label: "Mon", status: "done" },
  { date: "2026-12-15", label: "Tue", status: "done" },
  { date: "2026-12-16", label: "Wed", status: "missed" },
  { date: "2026-12-17", label: "Thu", status: "rest" },
  { date: "2026-12-18", label: "Fri", status: "planned" },
  { date: "2026-12-19", label: "Sat", status: "planned" },
  { date: "2026-12-20", label: "Sun", status: "today" },
];

const meta = {
  title: "Core/Components/WeekStrip",
  component: WeekStrip,
  args: {
    days: week,
    selected: "2026-12-20",
  },
  decorators: [
    (Story) => (
      <Box maw={480}>
        <Story />
      </Box>
    ),
  ],
} satisfies Meta<typeof WeekStrip>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Static: Story = {};

export const NothingSelected: Story = {
  args: { selected: undefined },
};

export const AllStatuses: Story = {
  args: {
    days: [
      { date: "2026-12-14", label: "Mon", status: "planned" },
      { date: "2026-12-15", label: "Tue", status: "done" },
      { date: "2026-12-16", label: "Wed", status: "missed" },
      { date: "2026-12-17", label: "Thu", status: "rest" },
      { date: "2026-12-18", label: "Fri", status: "today" },
      { date: "2026-12-19", label: "Sat" },
      { date: "2026-12-20", label: "Sun" },
    ],
    selected: "2026-12-18",
  },
};

// Tab to a day and press Enter or Space to select it.
function SelectableStrip() {
  const [selected, setSelected] = useState<string | undefined>("2026-12-18");
  return <WeekStrip days={week} selected={selected} onSelect={setSelected} ariaLabel="Choose a day" />;
}

export const Selectable: Story = {
  render: () => <SelectableStrip />,
};
