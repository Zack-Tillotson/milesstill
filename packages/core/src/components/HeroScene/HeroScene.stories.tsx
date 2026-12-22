import type { Meta, StoryObj } from "@storybook/react-vite";
import { Box } from "@mantine/core";
import { HeroScene } from "./HeroScene";

const meta = {
  title: "Core/Components/HeroScene",
  component: HeroScene,
  parameters: { layout: "fullscreen" },
  decorators: [
    (Story) => (
      <Box h={480} style={{ background: "var(--milesstill-ink)" }}>
        <Story />
      </Box>
    ),
  ],
} satisfies Meta<typeof HeroScene>;

export default meta;
type Story = StoryObj<typeof meta>;

// The front page's hero scene. The ridges scroll sideways for ever, slowly, the near one faster. The sun stays still.
export const Default: Story = {};

// Stopped where it is, as it is when the visitor presses pause.
export const Paused: Story = { args: { paused: true } };

// Phone width: the scene is sized by its height, so the ridges look the same and the box shows less of them.
export const Phone: Story = {
  decorators: [
    (Story) => (
      <Box h={280} maw={390} style={{ background: "var(--milesstill-ink)" }}>
        <Story />
      </Box>
    ),
  ],
};
