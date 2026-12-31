"use client";

import { PlanEditorView } from "@milesstill/training";

// The owner's plan (FR-005): one plan, edited in place. Saving writes the plan and the workouts in its weeks, so the
// training page shows what was saved.
export function PlanView() {
  return <PlanEditorView />;
}
