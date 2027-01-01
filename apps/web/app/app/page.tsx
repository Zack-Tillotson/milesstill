"use client";

import { useRace } from "@milesstill/race-day";
import { TrainingView } from "@milesstill/training";

// The owner's training (FR-008, FR-010): this week's workouts first, then progress against the plan. A workout opens in
// full at `/app/workout/?w=`; strength links to its day. The race comes from the Race Day data, and the training package takes it as a prop.
export default function Page() {
  const { race } = useRace();
  return (
    <TrainingView
      race={race ?? null}
      detailHref={(workoutId) => `/app/workout/?w=${encodeURIComponent(workoutId)}`}
      strengthHref={(date, sessionId) => `/app/strength/?d=${date}${sessionId ? `&s=${encodeURIComponent(sessionId)}` : ""}`}
    />
  );
}
