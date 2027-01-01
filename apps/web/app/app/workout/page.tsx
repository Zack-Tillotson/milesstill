"use client";

import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { WorkoutDetailView } from "@milesstill/training";

// One planned workout in full (FR-008, FR-009). Reads `?w=` (the workout id) inside Suspense. A link with no id shows the
// workout is not in the plan.
function WorkoutRoute() {
  const params = useSearchParams();
  const workoutId = params.get("w") ?? "";
  return (
    <WorkoutDetailView
      workoutId={workoutId}
      backHref="/app/"
      logHref={(id) => `/app/log/?w=${encodeURIComponent(id)}`}
      editLogHref={(ref) => `/app/log/?l=${encodeURIComponent(ref)}`}
      strengthHref={(date, sessionId) => `/app/strength/?d=${date}${sessionId ? `&s=${encodeURIComponent(sessionId)}` : ""}`}
    />
  );
}

export default function Page() {
  return (
    <Suspense fallback={null}>
      <WorkoutRoute />
    </Suspense>
  );
}
