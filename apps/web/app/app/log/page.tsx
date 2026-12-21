"use client";

import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { ImportedRunView, LogRunView, parseLogRef } from "@milestill/training";
import { EmptyState, icons } from "@milestill/core";

// `?l=<date>_<logId>` opens an existing or imported run (FR-016, FR-017). `?w=<workoutId>` logs a planned run.
// Without either, a new run is logged.
function LogRoute() {
  const params = useSearchParams();
  const logParam = params.get("l");
  if (logParam !== null) {
    const ref = parseLogRef(logParam);
    if (!ref) {
      return (
        <EmptyState
          icon={<icons.log size={40} weight="duotone" />}
          title="This run link is not valid"
          description="Open the run from your week or your runs list."
        />
      );
    }
    return <ImportedRunView logId={ref.logId} date={ref.date} />;
  }
  return <LogRunView workoutId={params.get("w") ?? undefined} backHref="/app/" />;
}

export default function Page() {
  return (
    <Suspense fallback={null}>
      <LogRoute />
    </Suspense>
  );
}
