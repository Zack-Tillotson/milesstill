import type { ReactNode } from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { Box } from "@mantine/core";
import { NotificationsView } from "./NotificationsView";
import { StoryHarness } from "../../storybook/StoryHarness";
import { demoIds } from "../../memory/demo";

const athleteRoles = ["athlete"] as const;

// The app's router link wraps each linked item. A plain anchor stands in for it here.
const renderLink = ({ href, children }: { href: string; children: ReactNode }) => (
  <a href={href} style={{ display: "block", color: "inherit", textDecoration: "none" }}>
    {children}
  </a>
);

const meta = {
  title: "Messaging/Views/Notifications",
  component: NotificationsView,
  args: {
    hrefFor: (notification) => notification.link,
    renderLink,
  },
  decorators: [
    (Story) => (
      <Box ta="right" maw={360} ml="auto">
        <Story />
      </Box>
    ),
  ],
  render: (args) => (
    <StoryHarness uid={demoIds.athlete} roles={athleteRoles}>
      <NotificationsView {...args} />
    </StoryHarness>
  ),
} satisfies Meta<typeof NotificationsView>;

export default meta;
type Story = StoryObj<typeof meta>;

// Two unread (the badge says 2) and one already read. Click the bell to open the list.
export const Unread: Story = {};

export const Empty: Story = {
  render: (args) => (
    <StoryHarness uid={demoIds.athlete} roles={athleteRoles} seed={{ notifications: {} }}>
      <NotificationsView {...args} />
    </StoryHarness>
  ),
};

export const Loading: Story = {
  render: (args) => (
    <StoryHarness uid={demoIds.athlete} roles={athleteRoles} seed={{ behaviour: { reads: "pending", writes: "ok" } }}>
      <NotificationsView {...args} />
    </StoryHarness>
  ),
};

export const ReadError: Story = {
  render: (args) => (
    <StoryHarness uid={demoIds.athlete} roles={athleteRoles} seed={{ behaviour: { reads: "error", writes: "ok" } }}>
      <NotificationsView {...args} />
    </StoryHarness>
  ),
};
