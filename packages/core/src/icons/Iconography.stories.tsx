import type { Meta, StoryObj } from "@storybook/react-vite";
import { Iconography } from "./Iconography";

const meta = {
  title: "Brand/Iconography",
  component: Iconography,
  parameters: { layout: "fullscreen" },
} satisfies Meta<typeof Iconography>;

export default meta;
export const Set: StoryObj<typeof meta> = {};
