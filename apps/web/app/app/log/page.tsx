"use client";

import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { useAuth } from "../../../src/auth/AuthProvider";
import { LogEntryView } from "../../../src/views/LogEntry/LogEntryView";

// Reads `?w=` (a planned run) and `?l=` (an existing run) in the route, inside Suspense, and passes them down.
function LogRoute() {
  const params = useSearchParams();
  const { user } = useAuth();
  return (
    <LogEntryView
      workoutId={params.get("w") ?? undefined}
      logRef={params.get("l") ?? undefined}
      viewerName={user?.displayName || "Athlete"}
    />
  );
}

export default function Page() {
  return (
    <Suspense fallback={null}>
      <LogRoute />
    </Suspense>
  );
}
