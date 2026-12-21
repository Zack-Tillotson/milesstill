"use client";

import { WeekPlanView } from "@milestill/training";

// The athlete's week (FR-008). Links carry the planned workout id (`w`) or a log reference (`l`).
export default function Page() {
  return (
    <WeekPlanView
      logHref={(workoutId) => `/app/log/?w=${encodeURIComponent(workoutId)}`}
      editLogHref={(logRef) => `/app/log/?l=${encodeURIComponent(logRef)}`}
    />
  );
}
