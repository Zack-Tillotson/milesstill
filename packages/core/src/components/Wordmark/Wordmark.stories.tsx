import type { Meta, StoryObj } from "@storybook/react-vite";
import { Stack } from "@mantine/core";
import { Wordmark } from "./Wordmark";

const meta = {
  title: "Core/Components/Wordmark",
  component: Wordmark,
  args: { variant: "onWhite", height: 40 },
} satisfies Meta<typeof Wordmark>;

export default meta;
type Story = StoryObj<typeof meta>;

export const OnWhite: Story = {};

export const OnInk: Story = {
  args: { variant: "onInk" },
  render: (args) => (
    <div style={{ background: "#12161A", padding: 24, borderRadius: 4 }}>
      <Wordmark {...args} />
    </div>
  ),
};

export const MonoInk: Story = { args: { variant: "monoInk" } };

export const MonoWhite: Story = {
  args: { variant: "monoWhite" },
  render: (args) => (
    <div style={{ background: "#12161A", padding: 24, borderRadius: 4 }}>
      <Wordmark {...args} />
    </div>
  ),
};

// The minimum size is 16 px high (docs/brand/logo.md). Below that, use BrandMark.
export const AtMinimumSize: Story = {
  args: { height: 16 },
  render: (args) => (
    <Stack gap="xs" align="flex-start">
      <Wordmark {...args} />
    </Stack>
  ),
};
