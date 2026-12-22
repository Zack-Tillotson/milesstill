"use client";

import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { PublicCoachProfileView } from "@milesstill/coaching";
import { PublicCoachingProvider } from "../../src/data/PublicCoachingProvider";
import { SiteHeader } from "../../src/views/Shared/SiteHeader";

// Reads ?c= (the coach id). Public: no sign-in needed.
function CoachRoute() {
  const coachId = useSearchParams().get("c") ?? undefined;
  return <PublicCoachProfileView coachId={coachId} />;
}

export default function Page() {
  return (
    <>
      <SiteHeader />
      <PublicCoachingProvider>
        <Suspense fallback={null}>
          <CoachRoute />
        </Suspense>
      </PublicCoachingProvider>
    </>
  );
}
