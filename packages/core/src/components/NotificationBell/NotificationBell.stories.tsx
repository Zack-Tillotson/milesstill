import type { Meta, StoryObj } from "@storybook/react-vite";
import { Box } from "@mantine/core";
import { NotificationBell } from "./NotificationBell";

const meta = {
  title: "Core/Components/NotificationBell",
  component: NotificationBell,
  args: {
    count: 2,
    items: sampleItems(),
    label: "Notifications",
    onOpen: () => undefined,
    onClearAll: () => undefined,
  },
  decorators: [
    (Story) => (
      <Box ta="right" maw={360} ml="auto">
        <Story />
      </Box>
    ),
  ],
} satisfies Meta<typeof NotificationBell>;

export default meta;
type Story = StoryObj<typeof meta>;

// Click the bell to open the menu.
export const Default: Story = {};

export const NoUnread: Story = {
  args: { count: 0 },
};

export const Empty: Story = {
  args: { count: 0, items: [] },
};

export const EmptyWithCustomLabel: Story = {
  args: { count: 0, items: [], emptyLabel: "You are all caught up" },
};

export const ManyUnread: Story = {
  args: { count: 120 },
};

// Each item has a dismiss button, and the menu has Clear all. Both take the item off the bell.
export const Dismissable: Story = {
  args: {
    items: sampleItems().map((item) => ({ ...item, onDismiss: () => undefined })),
  },
};

// The app's router link wraps each linked item. Here a plain anchor stands in for it.
export const WithRenderLink: Story = {
  args: {
    renderLink: ({ href, children }) => (
      <a href={href} style={{ display: "block", color: "inherit" }}>
        {children}
      </a>
    ),
  },
};

// Kept below the meta so the story title is the first title in the file.
function sampleItems() {
  const items = [
    {
      id: "1",
      title: "Your coach left a note",
      body: "Keep Thursday's tempo run easy if your legs are heavy.",
      unread: true,
      href: "#",
    },
    {
      id: "2",
      title: "Garmin sync finished",
      body: "Four runs were added to Tuesday and Saturday.",
      unread: true,
    },
    {
      id: "3",
      title: "Race Day check-in is open",
      body: "Share your location before the start.",
      href: "#",
    },
  ];
  return items;
}
