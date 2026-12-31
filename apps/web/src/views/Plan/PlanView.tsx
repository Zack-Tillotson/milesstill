"use client";

import { LoadingState } from "@milesstill/core";
import { useRace } from "@milesstill/race-day";
import { PlanEditorView } from "@milesstill/training";

// The owner's plan (FR-005): one plan, edited in place. Its end is the race day (ADR-027), so the page reads the race first
// and passes it to the editor. Saving writes the plan and the workouts in its weeks, so the training page shows what was saved.
export function PlanView() {
  const { race, error } = useRace();
  if (race === undefined && !error) return <LoadingState label="Loading your plan" />;
  return <PlanEditorView race={race ?? null} />;
}
