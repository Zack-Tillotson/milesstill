"use client";

import { TrainingView } from "@milesstill/training";

// The athlete's training (FR-008, FR-010): this week's workouts, then progress. Links carry the planned workout id (`w`)
// or a log reference (`l`).
export default function Page() {
  return (
    <TrainingView
      logHref={(workoutId) => `/app/log/?w=${encodeURIComponent(workoutId)}`}
      editLogHref={(logRef) => `/app/log/?l=${encodeURIComponent(logRef)}`}
      strengthHref={(date, sessionId) => `/app/strength/?d=${date}${sessionId ? `&s=${encodeURIComponent(sessionId)}` : ""}`}
    />
  );
}
