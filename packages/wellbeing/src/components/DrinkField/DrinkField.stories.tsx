import type { ReactNode } from "react";
import { Box } from "@mantine/core";
import { DrinkField } from "./DrinkField";

const meta = {
  title: "Wellbeing/Components/DrinkField",
  component: DrinkField,
  args: { value: 2, onChange: () => undefined },
  argTypes: { onChange: { control: false, table: { disable: true } } },
  decorators: [(Story: () => ReactNode) => <Box maw={390}><Story /></Box>],
};

export default meta;

/** A count of drinks for the day. */
export const Default = {};

/** Nothing logged for the day: the field is blank, and means none. */
export const Blank = { args: { value: "" } };

/** A count out of range: the message says what to enter. */
export const Invalid = { args: { value: 80, error: "Enter a whole number from 0 to 50." } };
