import type { Meta, StoryObj } from "@storybook/react-vite";
import { DuskRidge } from "./DuskRidge";

const meta = {
  title: "Core/Components/DuskRidge",
  component: DuskRidge,
  args: { width: "100%" },
  parameters: { layout: "fullscreen" },
} satisfies Meta<typeof DuskRidge>;

export default meta;
type Story = StoryObj<typeof meta>;

// The brand hero illustration: ink to violet sky, one lime point of light on the middle ridge.
export const Default: Story = {};
