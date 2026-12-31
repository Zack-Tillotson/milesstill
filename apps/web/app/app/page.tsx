"use client";

import { useRace } from "@milesstill/race-day";
import { TrainingView } from "@milesstill/training";

// The owner's training (FR-008, FR-010): the countdown to the race, this week's workouts, then progress. Links carry the
// planned workout id (`w`) or a log reference (`l`). The race comes from the Race Day data, and the training package takes it as a prop.
export default function Page() {
  const { race } = useRace();
  return (
    <TrainingView
      race={race ?? null}
      logHref={(workoutId) => `/app/log/?w=${encodeURIComponent(workoutId)}`}
      editLogHref={(logRef) => `/app/log/?l=${encodeURIComponent(logRef)}`}
      strengthHref={(date, sessionId) => `/app/strength/?d=${date}${sessionId ? `&s=${encodeURIComponent(sessionId)}` : ""}`}
    />
  );
}
