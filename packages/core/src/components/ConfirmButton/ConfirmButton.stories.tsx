import type { Meta, StoryObj } from "@storybook/react-vite";
import { ConfirmButton } from "./ConfirmButton";

const meta = {
  title: "Core/Components/ConfirmButton",
  component: ConfirmButton,
  args: {
    label: "Delete run",
    onConfirm: () => undefined,
  },
} satisfies Meta<typeof ConfirmButton>;

export default meta;
type Story = StoryObj<typeof meta>;

// Press once to arm, then press again to confirm. Press Escape or move focus away to cancel.
export const Default: Story = {};

export const CustomLabels: Story = {
  args: { label: "Leave group", confirmLabel: "Yes, leave the group", color: "warning", variant: "light" },
};

export const Loading: Story = {
  args: { loading: true },
};

export const Disabled: Story = {
  args: { disabled: true },
};
