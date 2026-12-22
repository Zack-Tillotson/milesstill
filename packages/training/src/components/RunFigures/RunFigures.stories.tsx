import type { ReactNode } from "react";
import { Box } from "@mantine/core";
import { RunFigures } from "./RunFigures";

const meta = {
  title: "Training/Components/RunFigures",
  component: RunFigures,
  args: { distanceMetres: 10000, durationSeconds: 3120, zone: 2, unit: "km" },
  decorators: [
    (Story: () => ReactNode) => (
      <Box maw={420}>
        <Story />
      </Box>
    ),
  ],
};

export default meta;

export const WithZone = {};

export const WithoutZone = {
  args: { zone: undefined },
};

export const NoDistance = {
  args: { distanceMetres: 0, durationSeconds: 0, zone: undefined },
};

// The same run in miles. The pace is per mile as well.
export const InMiles = { args: { unit: "mi" } };
