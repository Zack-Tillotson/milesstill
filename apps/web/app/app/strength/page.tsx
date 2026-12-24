"use client";

import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { StrengthLogView } from "@milesstill/training";
import { isDateKey } from "@milesstill/shared";

// Log a strength session by hand (D-123, FR-025). Reads `?d=` (the day) and `?s=` (a session to edit), inside Suspense.
function StrengthRoute() {
  const params = useSearchParams();
  const day = params.get("d");
  return <StrengthLogView date={day && isDateKey(day) ? day : undefined} sessionId={params.get("s") ?? undefined} backHref="/app/" />;
}

export default function Page() {
  return (
    <Suspense fallback={null}>
      <StrengthRoute />
    </Suspense>
  );
}
