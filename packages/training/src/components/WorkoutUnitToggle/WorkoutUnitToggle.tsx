"use client";

import { Button } from "@mantine/core";
import { otherUnit, unitLabel, type DistanceUnit } from "@milesstill/core";

type Props = {
  /** The unit the workout is showing in now. The button offers the other one. */
  unit: DistanceUnit;
  onFlip: () => void;
};

// Flips one workout between miles and kilometres. It never changes the account setting, so it reads as a quiet link.
export function WorkoutUnitToggle({ unit, onFlip }: Props) {
  const next = unitLabel(otherUnit(unit)).toLowerCase();
  return (
    <Button variant="subtle" size="compact-xs" onClick={onFlip} aria-label={`Show this workout in ${next}`}>
      Show in {next}
    </Button>
  );
}
