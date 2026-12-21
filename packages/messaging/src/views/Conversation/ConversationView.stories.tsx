import type { Meta, StoryObj } from "@storybook/react-vite";
import { Box } from "@mantine/core";
import { ConversationView } from "./ConversationView";
import { StoryHarness } from "../../storybook/StoryHarness";
import { at, demoIds } from "../../memory/demo";
import type { Message } from "../../model/records";

const athleteRoles = ["athlete"] as const;
const coachRoles = ["coach"] as const;

/** Sixty messages over ten days, so the list scrolls and the day headings repeat. */
function longConversation(): Message[] {
  const { coach, athlete } = demoIds;
  const lines = [
    "Morning. Recovery run today, heart rate under 140.",
    "Done. Easy and short. Legs are fine.",
    "Good. Tomorrow is the hill session. Warm up for at least fifteen minutes.",
    "Warm up done. Hills felt steady, I held back on the last one.",
    "That is the right call. Note the cadence if you can.",
  ];
  const messages: Message[] = [];
  for (let day = 9; day >= 0; day -= 1) {
    for (let i = 0; i < 6; i += 1) {
      const id = `long-${day}-${i}`;
      const fromCoach = i % 2 === 0;
      messages.push({
        id,
        senderId: fromCoach ? coach : athlete,
        text: lines[i % lines.length],
        sentAt: at(day, 7 + i * 2, 10 + i * 3),
      });
    }
  }
  return messages;
}

const meta = {
  title: "Messaging/Views/Conversation",
  component: ConversationView,
  args: { viewerRole: "athlete" },
  decorators: [
    (Story) => (
      <Box maw={420} mx="auto">
        <Story />
      </Box>
    ),
  ],
  render: (args) => (
    <StoryHarness uid={demoIds.athlete} roles={athleteRoles}>
      <ConversationView {...args} />
    </StoryHarness>
  ),
} satisfies Meta<typeof ConversationView>;

export default meta;
type Story = StoryObj<typeof meta>;

// Alex Chen's conversation with Sam Rivera: twelve messages over three days.
export const Default: Story = {};

export const Empty: Story = {
  render: (args) => (
    <StoryHarness uid={demoIds.athlete} roles={athleteRoles} seed={{ conversations: {} }}>
      <ConversationView {...args} />
    </StoryHarness>
  ),
};

// The athlete has no coach yet, so messaging has not started.
export const NoCoach: Story = {
  render: (args) => (
    <StoryHarness uid={demoIds.athlete} roles={athleteRoles} seed={{ coaches: {} }}>
      <ConversationView {...args} />
    </StoryHarness>
  ),
};

export const LongConversation: Story = {
  render: (args) => (
    <StoryHarness uid={demoIds.athlete} roles={athleteRoles} seed={{ conversations: { [demoIds.athlete]: longConversation() } }}>
      <ConversationView {...args} />
    </StoryHarness>
  ),
};

// Type a message and send: the send stays in progress, so the composer shows its sending state.
export const Sending: Story = {
  render: (args) => (
    <StoryHarness uid={demoIds.athlete} roles={athleteRoles} seed={{ behaviour: { reads: "ok", writes: "pending" } }}>
      <ConversationView {...args} />
    </StoryHarness>
  ),
};

// Type a message and send: the send fails, and the error offers a retry with the text kept.
export const SendError: Story = {
  render: (args) => (
    <StoryHarness uid={demoIds.athlete} roles={athleteRoles} seed={{ behaviour: { reads: "ok", writes: "fail" } }}>
      <ConversationView {...args} />
    </StoryHarness>
  ),
};

export const Loading: Story = {
  render: (args) => (
    <StoryHarness uid={demoIds.athlete} roles={athleteRoles} seed={{ behaviour: { reads: "pending", writes: "ok" } }}>
      <ConversationView {...args} />
    </StoryHarness>
  ),
};

export const ReadError: Story = {
  render: (args) => (
    <StoryHarness uid={demoIds.athlete} roles={athleteRoles} seed={{ behaviour: { reads: "error", writes: "ok" } }}>
      <ConversationView {...args} />
    </StoryHarness>
  ),
};

// The coach's side of the same conversation. The coach passes the athlete's id.
export const CoachView: Story = {
  args: { viewerRole: "coach", athleteId: demoIds.athlete, otherPartyName: "Alex Chen" },
  render: (args) => (
    <StoryHarness uid={demoIds.coach} roles={coachRoles}>
      <ConversationView {...args} />
    </StoryHarness>
  ),
};

// A coach who opens an athlete with no coach. Unusual, but the view must still explain it.
export const CoachViewWithoutCoach: Story = {
  args: { viewerRole: "coach", athleteId: demoIds.athlete, otherPartyName: "Alex Chen" },
  render: (args) => (
    <StoryHarness uid={demoIds.coach} roles={coachRoles} seed={{ coaches: {} }}>
      <ConversationView {...args} />
    </StoryHarness>
  ),
};
