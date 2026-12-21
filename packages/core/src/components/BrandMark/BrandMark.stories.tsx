import type { Meta, StoryObj } from "@storybook/react-vite";
import { Group } from "@mantine/core";
import { BrandMark } from "./BrandMark";

const meta = {
  title: "Core/Components/BrandMark",
  component: BrandMark,
  args: { variant: "ink", size: 96 },
} satisfies Meta<typeof BrandMark>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Ink: Story = {};

export const White: Story = { args: { variant: "white" } };

// The icon at the sizes it is used: favicon, navigation, and the app icon.
export const Sizes: Story = {
  render: () => (
    <Group align="flex-end" gap="lg">
      <BrandMark size={128} />
      <BrandMark size={64} />
      <BrandMark size={32} />
      <BrandMark size={16} />
    </Group>
  ),
};
