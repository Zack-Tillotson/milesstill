import type { Meta, StoryObj } from "@storybook/react-vite";
import { ShowcasePage } from "./ShowcasePage";

const meta = {
  title: "Core/Showcase",
  component: ShowcasePage,
  parameters: {
    layout: "fullscreen",
  },
} satisfies Meta<typeof ShowcasePage>;

export default meta;
type Story = StoryObj<typeof meta>;

export const AllComponents: Story = {};
