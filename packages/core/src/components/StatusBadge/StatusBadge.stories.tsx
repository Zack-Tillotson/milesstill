import type { Meta, StoryObj } from "@storybook/react-vite";
import { Group } from "@mantine/core";
import { StatusBadge } from "./StatusBadge";

const meta = {
  title: "Core/Components/StatusBadge",
  component: StatusBadge,
  args: {
    status: "success",
    children: "Logged",
  },
} satisfies Meta<typeof StatusBadge>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const Warning: Story = {
  args: { status: "warning", children: "Key expires in 6 days" },
};

export const Error: Story = {
  args: { status: "error", children: "Missed" },
};

export const Info: Story = {
  args: { status: "info", children: "Not yet set" },
};

export const Neutral: Story = {
  args: { status: "neutral", children: "Rest day" },
};

// Each status has its own colour and icon. The word says the status, so colour is never the only cue.
export const AllStatuses: Story = {
  render: () => (
    <Group>
      <StatusBadge status="success">Done</StatusBadge>
      <StatusBadge status="warning">Key expires soon</StatusBadge>
      <StatusBadge status="error">Missed</StatusBadge>
      <StatusBadge status="info">Not yet set</StatusBadge>
      <StatusBadge status="neutral">Rest day</StatusBadge>
    </Group>
  ),
};
