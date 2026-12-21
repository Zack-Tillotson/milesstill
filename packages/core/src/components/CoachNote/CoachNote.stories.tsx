import type { Meta, StoryObj } from "@storybook/react-vite";
import { CoachNote } from "./CoachNote";

const meta = {
  title: "Core/Components/CoachNote",
  component: CoachNote,
  args: {
    context: "Week 3",
    children: "Why this week: back-to-back long runs teach your legs to run tired. Keep both easy.",
  },
} satisfies Meta<typeof CoachNote>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const WithoutContext: Story = {
  args: { context: undefined },
};
