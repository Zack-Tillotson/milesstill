import type { Meta, StoryObj } from "@storybook/react-vite";
import { Anchor, Box, Button, Group } from "@mantine/core";
import { icons } from "../../icons";
import { PageHeader } from "./PageHeader";

const meta = {
  title: "Core/Components/PageHeader",
  component: PageHeader,
  args: {
    title: "This week",
    description: "Week 3 of 12. Your coach set these runs on Sunday.",
  },
} satisfies Meta<typeof PageHeader>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const WithBack: Story = {
  args: {
    back: (
      <Anchor href="#" size="sm">
        <Group gap={6} wrap="nowrap">
          <icons.back size={16} weight="duotone" />
          Back to plans
        </Group>
      </Anchor>
    ),
  },
};

export const WithActions: Story = {
  args: {
    actions: (
      <>
        <Button variant="light" leftSection={<icons.edit size={16} weight="duotone" />}>
          Edit week
        </Button>
        <Button leftSection={<icons.add size={16} weight="duotone" />}>Log a run</Button>
      </>
    ),
  },
};

export const Everything: Story = {
  args: {
    back: (
      <Anchor href="#" size="sm">
        <Group gap={6} wrap="nowrap">
          <icons.back size={16} weight="duotone" />
          Back to plans
        </Group>
      </Anchor>
    ),
    actions: <Button leftSection={<icons.add size={16} weight="duotone" />}>Log a run</Button>,
  },
};

// Narrow, as on a phone: the actions wrap under the title.
export const Narrow: Story = {
  args: { ...Everything.args },
  // 360px phone less the story's 16px padding on each side.
  render: (args) => (
    <Box w={328}>
      <PageHeader {...args} />
    </Box>
  ),
};
