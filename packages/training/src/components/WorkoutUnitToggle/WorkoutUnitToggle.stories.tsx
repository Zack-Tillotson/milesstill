import { useState } from "react";
import { Stack, Text } from "@mantine/core";
import { formatDistance, otherUnit, type DistanceUnit } from "@milesstill/core";
import { WorkoutUnitToggle } from "./WorkoutUnitToggle";

export default {
  title: "Training/Components/WorkoutUnitToggle",
  component: WorkoutUnitToggle,
};

function Example({ start }: { start: DistanceUnit }) {
  const [unit, setUnit] = useState<DistanceUnit>(start);
  return (
    <Stack gap="xs" align="flex-start">
      <Text fw={700}>{formatDistance(16_093.44, unit)}</Text>
      <WorkoutUnitToggle unit={unit} onFlip={() => setUnit(otherUnit(unit))} />
    </Stack>
  );
}

// A workout in miles, offering kilometers. Pressing the button flips the figure and the offer.
export const InMiles = { render: () => <Example start="mi" /> };

// The same workout in kilometers, offering miles.
export const InKilometres = { render: () => <Example start="km" /> };
