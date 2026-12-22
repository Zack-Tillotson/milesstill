import type { Meta, StoryObj } from "@storybook/react-vite";
import { Box } from "@mantine/core";
import { HeroScene } from "./HeroScene";

const meta = {
  title: "Core/Components/HeroScene",
  component: HeroScene,
  parameters: { layout: "fullscreen" },
  decorators: [
    (Story) => (
      <Box h={480} style={{ background: "var(--milestill-ink)" }}>
        <Story />
      </Box>
    ),
  ],
} satisfies Meta<typeof HeroScene>;

export default meta;
type Story = StoryObj<typeof meta>;

// The front page's hero scene. The ridges pan in from the side, the nearest fastest, and the trail is drawn. Then the sun rises from behind the far ridge. Once. Reload the story to see it again.
export const Default: Story = {};

// Phone width: the scene crops from the sides and keeps the sun in view.
export const Phone: Story = {
  decorators: [
    (Story) => (
      <Box h={260} maw={390} style={{ background: "var(--milestill-ink)" }}>
        <Story />
      </Box>
    ),
  ],
};
