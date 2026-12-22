"use client";

import { useState } from "react";
import { otherUnit, type DistanceUnit } from "@milesstill/core";
import { useUnits } from "@milesstill/identity";

/**
 * The unit a workout shows in: the viewer's own setting, until they flip it. The flip lasts for this visit to the page
 * and is never saved, so the setting on the account page stays as it was (D-120).
 */
export function useWorkoutUnit(): { unit: DistanceUnit; flipped: boolean; flip: () => void } {
  const { units } = useUnits();
  const [flipped, setFlipped] = useState(false);
  const unit = flipped ? otherUnit(units) : units;
  return { unit, flipped, flip: () => setFlipped((current) => !current) };
}
