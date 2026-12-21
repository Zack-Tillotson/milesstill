"use client";

import { Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useAuth } from "../../../../src/auth/AuthProvider";
import { CoachAthleteView } from "../../../../src/views/CoachAthlete/CoachAthleteView";

// Reads `?a=` (the athlete) in the route, inside Suspense. Ending coaching goes back to the athlete list.
function CoachAthleteRoute() {
  const router = useRouter();
  const athleteId = useSearchParams().get("a") || undefined;
  const { user } = useAuth();
  return (
    <CoachAthleteView
      athleteId={athleteId}
      viewerName={user?.displayName || "Coach"}
      onEnded={() => router.replace("/app/coach/")}
    />
  );
}

export default function Page() {
  return (
    <Suspense fallback={null}>
      <CoachAthleteRoute />
    </Suspense>
  );
}
