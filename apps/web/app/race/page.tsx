"use client";

import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { RaceFollowerView } from "@milesstill/race-day";
import { PublicRaceDayProvider } from "../../src/data/PublicRaceDayProvider";
import { SiteHeader } from "../../src/views/Shared/SiteHeader";

// The follower's race page (PRD FR-011). Public: no sign-in. `?t=` is the link id the athlete shared.
// Public pages sit outside DataProviders, so this route mounts the public port itself.
function RaceFollowerRoute() {
  const linkId = useSearchParams().get("t") ?? "";
  return <RaceFollowerView linkId={linkId} />;
}

export default function Page() {
  return (
    <>
      <SiteHeader />
      <PublicRaceDayProvider>
        <Suspense fallback={null}>
          <RaceFollowerRoute />
        </Suspense>
      </PublicRaceDayProvider>
    </>
  );
}
