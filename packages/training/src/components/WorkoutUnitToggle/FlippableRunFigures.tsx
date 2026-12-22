"use client";

import type { ComponentProps } from "react";

import { RunFigures } from "../RunFigures/RunFigures";
import { WorkoutUnitToggle } from "./WorkoutUnitToggle";
import { useWorkoutUnit } from "./useWorkoutUnit";

type Props = Omit<ComponentProps<typeof RunFigures>, "unit">;

// A run's figures, with a link to show them in the other unit for this visit (D-120). Each block flips on its own.
export function FlippableRunFigures(props: Props) {
  const { unit, flip } = useWorkoutUnit();
  return (
    <div style={{ display: "grid", gap: "var(--mantine-spacing-xs)" }}>
      <RunFigures {...props} unit={unit} />
      <div>
        <WorkoutUnitToggle unit={unit} onFlip={flip} />
      </div>
    </div>
  );
}
