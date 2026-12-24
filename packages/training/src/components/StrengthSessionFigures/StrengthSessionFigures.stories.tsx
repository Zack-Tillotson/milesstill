import type { ReactNode } from "react";
import { Box } from "@mantine/core";
import { StrengthSessionFigures } from "./StrengthSessionFigures";

const meta = {
  title: "Training/Components/StrengthSessionFigures",
  component: StrengthSessionFigures,
  args: { session: { durationSeconds: 2640, zone: 2, totalSets: 24, totalReps: 240 } },
  decorators: [
    (Story: () => ReactNode) => (
      <Box maw={420}>
        <Story />
      </Box>
    ),
  ],
};

export default meta;

// A session logged by hand: time, zone, sets and reps.
export const Default = {};

// An imported session, which also carries heart rate and calories.
export const FromGarmin = {
  args: { session: { durationSeconds: 3120, zone: 3, totalSets: 18, totalReps: 150, averageHeartRate: 118, maxHeartRate: 146, calories: 310 } },
};

// A session with only a time. Everything else is optional.
export const TimeOnly = { args: { session: { durationSeconds: 1800 } } };
