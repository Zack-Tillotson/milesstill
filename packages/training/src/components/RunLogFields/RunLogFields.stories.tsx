import type { ReactNode } from "react";
import { useState, type ComponentProps } from "react";
import { Box } from "@mantine/core";
import { RunLogFields, type RunLogForm } from "./RunLogFields";

type RunLogFieldsProps = ComponentProps<typeof RunLogFields>;

const meta = {
  title: "Training/Components/RunLogFields",
  component: RunLogFields,
  decorators: [
    (Story: () => ReactNode) => (
      <Box maw={390}>
        <Story />
      </Box>
    ),
  ],
  render: () => <Stateful />,
};

export default meta;

const empty: RunLogForm = { distanceMetres: null, durationSeconds: null, zone: null, feeling: null, comment: "" };

// The fields hold their own state here, so they can be tried by hand.
function Stateful({ initial = empty, unit = "mi" }: { initial?: RunLogForm; unit?: "mi" | "km" }) {
  const [value, setValue] = useState<RunLogForm>(initial);
  return <RunLogFields value={value} onChange={setValue} unit={unit} />;
}

export const Empty = {};

export const Filled = {
  render: () => (
    <Stateful initial={{ distanceMetres: 8000, durationSeconds: 2640, zone: 2, feeling: 6, comment: "Felt steady." }} />
  ),
};

export const WithErrors = {
  args: {
    value: empty,
    onChange: () => undefined,
    unit: "mi",
    errors: { distanceMetres: "Enter the distance.", durationSeconds: "Enter the time.", feeling: "Choose a feeling from 1 to 10." },
  },
  render: (args: RunLogFieldsProps) => <RunLogFields {...args} />,
};
