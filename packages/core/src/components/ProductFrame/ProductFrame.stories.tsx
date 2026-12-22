import type { Meta, StoryObj } from "@storybook/react-vite";
import { Text } from "@mantine/core";
import { ProductFrame } from "./ProductFrame";

const meta = {
  title: "Core/Components/ProductFrame",
  component: ProductFrame,
  args: {
    title: "Training",
    badge: "Sample plan",
    caption: "A sample week in the app. Not anyone's data.",
    children: <Text size="sm">The screen's content goes here.</Text>,
  },
} satisfies Meta<typeof ProductFrame>;

export default meta;
type Story = StoryObj<typeof meta>;

// A framed screen with a caption, as it sits on the front page.
export const Default: Story = {};

// A screen with no badge and no caption, for a view that names itself.
export const Plain: Story = { args: { badge: undefined, caption: undefined, title: "Check-in" } };

// A decorative frame: the content is hidden from screen readers and cannot take focus.
export const Decorative: Story = { args: { decorative: true } };
