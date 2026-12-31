import type { Meta, StoryObj } from "@storybook/react-vite";
import { Button } from "@mantine/core";
import { icons } from "../../icons";
import { EmptyState } from "./EmptyState";

const meta = {
  title: "Core/Components/EmptyState",
  component: EmptyState,
  args: {
    icon: <icons.plannedRun size={48} weight="duotone" />,
    title: "No runs planned yet",
    description: "The plan has no runs for this week yet. You will see them here as soon as they are added.",
  },
} satisfies Meta<typeof EmptyState>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const WithAction: Story = {
  args: {
    action: <Button leftSection={<icons.log size={16} weight="duotone" />}>Log a run</Button>,
  },
};

export const TitleOnly: Story = {
  args: { icon: undefined, description: undefined, title: "Nothing here" },
};
