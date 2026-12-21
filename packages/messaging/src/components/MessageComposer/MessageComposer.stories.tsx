import { useState } from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { Box } from "@mantine/core";
import { MessageComposer } from "./MessageComposer";
import { COMMENT_MAX_LENGTH, MESSAGE_MAX_LENGTH } from "../../model/records";

const meta = {
  title: "Messaging/Components/MessageComposer",
  component: MessageComposer,
  args: {
    label: "Message",
    value: "",
    onChange: () => undefined,
    onSend: () => undefined,
    maxLength: MESSAGE_MAX_LENGTH,
    placeholder: "Write to your coach",
  },
  decorators: [
    (Story) => (
      <Box maw={360}>
        <Story />
      </Box>
    ),
  ],
  // Keeps the text in state, so typing works in the story.
  render: function Render(args) {
    const [value, setValue] = useState(args.value);
    return <MessageComposer {...args} value={value} onChange={setValue} onSend={() => setValue("")} />;
  },
} satisfies Meta<typeof MessageComposer>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const Sending: Story = {
  args: { value: "Easy week, see you Monday", sending: true },
};

export const NearLimit: Story = {
  args: { value: "x".repeat(MESSAGE_MAX_LENGTH - 25) },
};

export const OverLimit: Story = {
  args: { value: "x".repeat(MESSAGE_MAX_LENGTH + 12) },
};

// The comment field: the shorter limit, and the compact wording used on a run.
export const Comment: Story = {
  args: {
    label: "Add a comment",
    placeholder: "Add a comment on this run",
    maxLength: COMMENT_MAX_LENGTH,
    sendLabel: "Post",
    sendingLabel: "Posting",
  },
};
