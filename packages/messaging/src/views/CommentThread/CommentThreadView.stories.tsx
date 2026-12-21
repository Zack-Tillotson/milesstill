import type { Meta, StoryObj } from "@storybook/react-vite";
import { Box } from "@mantine/core";
import { CommentThreadView } from "./CommentThreadView";
import { StoryHarness } from "../../storybook/StoryHarness";
import { demoIds, demoNames } from "../../memory/demo";

const coachRoles = ["coach"] as const;

const meta = {
  title: "Messaging/Views/CommentThread",
  component: CommentThreadView,
  args: {
    athleteId: demoIds.athlete,
    logId: demoIds.logId,
    viewerName: demoNames.coach,
  },
  decorators: [
    (Story) => (
      <Box maw={420} mx="auto">
        <Story />
      </Box>
    ),
  ],
  render: (args) => (
    <StoryHarness uid={demoIds.coach} roles={coachRoles}>
      <CommentThreadView {...args} />
    </StoryHarness>
  ),
} satisfies Meta<typeof CommentThreadView>;

export default meta;
type Story = StoryObj<typeof meta>;

// Three comments on one long run, from the coach and the athlete.
export const Default: Story = {};

export const NoComments: Story = {
  render: (args) => (
    <StoryHarness uid={demoIds.coach} roles={coachRoles} seed={{ comments: {} }}>
      <CommentThreadView {...args} />
    </StoryHarness>
  ),
};

export const Loading: Story = {
  render: (args) => (
    <StoryHarness uid={demoIds.coach} roles={coachRoles} seed={{ behaviour: { reads: "pending", writes: "ok" } }}>
      <CommentThreadView {...args} />
    </StoryHarness>
  ),
};

export const ReadError: Story = {
  render: (args) => (
    <StoryHarness uid={demoIds.coach} roles={coachRoles} seed={{ behaviour: { reads: "error", writes: "ok" } }}>
      <CommentThreadView {...args} />
    </StoryHarness>
  ),
};
