"use client";

import { Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useAuth } from "../../../../src/auth/AuthProvider";
import { CoachAthleteView } from "../../../../src/views/CoachAthlete/CoachAthleteView";

// Reads `?a=` (the athlete) and `?t=` (the tab, for a link from a notification) in the route, inside Suspense. Ending coaching
// goes back to the athlete list.
function CoachAthleteRoute() {
  const router = useRouter();
  const params = useSearchParams();
  const athleteId = params.get("a") || undefined;
  const { user } = useAuth();
  return (
    <CoachAthleteView
      athleteId={athleteId}
      initialTab={params.get("t") || undefined}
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
