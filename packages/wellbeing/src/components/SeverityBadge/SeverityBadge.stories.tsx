import { Group } from "@mantine/core";
import { SeverityBadge } from "./SeverityBadge";

export default {
  title: "Wellbeing/Components/SeverityBadge",
  component: SeverityBadge,
};

/** All three steps, mildest first. Each has its own colour and icon as well as its words. */
export const AllSteps = {
  render: () => (
    <Group gap="sm">
      <SeverityBadge severity="noticed" />
      <SeverityBadge severity="managing" />
      <SeverityBadge severity="needs-attention" />
    </Group>
  ),
};

export const Noticed = { args: { severity: "noticed" } };
export const Managing = { args: { severity: "managing" } };
export const NeedsAttention = { args: { severity: "needs-attention" } };
