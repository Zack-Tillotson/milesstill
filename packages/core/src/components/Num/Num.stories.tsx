import type { Meta, StoryObj } from "@storybook/react-vite";
import { Stack } from "@mantine/core";
import { Num } from "./Num";

const meta = {
  title: "Core/Components/Num",
  component: Num,
  args: { children: "47:10" },
} satisfies Meta<typeof Num>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

// Digits in a column must line up. Compare the right edges of these values.
export const Aligned: Story = {
  render: () => (
    <Stack gap={4} align="flex-end">
      <Num>5:02</Num>
      <Num>47:10</Num>
      <Num>1:33:07</Num>
      <Num>111:11</Num>
    </Stack>
  ),
};
