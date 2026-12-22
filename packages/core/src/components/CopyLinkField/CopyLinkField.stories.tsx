import type { Meta, StoryObj } from "@storybook/react-vite";
import { Box } from "@mantine/core";
import { CopyLinkField } from "./CopyLinkField";

const meta = {
  title: "Core/Components/CopyLinkField",
  component: CopyLinkField,
  args: {
    label: "Share link",
    value: "https://milesstill.example/r/7Hq2-vb8",
  },
} satisfies Meta<typeof CopyLinkField>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const CustomCopiedLabel: Story = {
  args: { copiedLabel: "Link copied" },
};

export const Narrow: Story = {
  // 360px phone less the story's 16px padding on each side.
  render: (args) => (
    <Box w={328}>
      <CopyLinkField {...args} />
    </Box>
  ),
};
