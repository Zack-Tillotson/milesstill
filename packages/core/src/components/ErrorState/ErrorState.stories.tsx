import type { Meta, StoryObj } from "@storybook/react-vite";
import { Box } from "@mantine/core";
import { ErrorState } from "./ErrorState";

const meta = {
  title: "Core/Components/ErrorState",
  component: ErrorState,
  args: {
    message: "We could not load your runs. Check your connection and try again.",
  },
} satisfies Meta<typeof ErrorState>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const WithRetry: Story = {
  args: { onRetry: () => undefined },
};

export const CustomCopy: Story = {
  args: {
    title: "Couldn't save your log",
    message: "Your run is kept on this device. It will be sent when you are back online.",
    onRetry: () => undefined,
    retryLabel: "Send again",
  },
};

export const Narrow: Story = {
  args: { onRetry: () => undefined },
  // 360px phone less the story's 16px padding on each side.
  render: (args) => (
    <Box w={328}>
      <ErrorState {...args} />
    </Box>
  ),
};
