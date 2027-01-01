import type { ReactNode } from "react";
import { Box } from "@mantine/core";
import { WeightField } from "./WeightField";

const meta = {
  title: "Wellbeing/Components/WeightField",
  component: WeightField,
  args: { pounds: 172, ounces: 13, onPoundsChange: () => undefined, onOuncesChange: () => undefined },
  argTypes: { onPoundsChange: { control: false, table: { disable: true } }, onOuncesChange: { control: false, table: { disable: true } } },
  decorators: [(Story: () => ReactNode) => <Box maw={390}><Story /></Box>],
};

export default meta;

/** A weigh-in for the day. */
export const Default = {};

/** No weigh-in for the day: the fields are blank, and the day stays a gap on the chart. */
export const Blank = { args: { pounds: "", ounces: "" } };

/** Ounces out of range: the message says what to enter. */
export const Invalid = { args: { pounds: 172, ounces: 20, error: "Ounces go from 0 to 15." } };
