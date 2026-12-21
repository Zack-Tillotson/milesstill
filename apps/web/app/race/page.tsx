"use client";

import { Suspense, useMemo } from "react";
import { useSearchParams } from "next/navigation";
import { createRaceDayPublicPorts } from "@milestill/firebase";
import { RaceDayProvider, RaceFollowerView } from "@milestill/race-day";
import { SiteHeader } from "../../src/views/Shared/SiteHeader";
import { firebaseApp } from "../firebase";

// The follower's race page (PRD FR-011). Public: no sign-in. `?t=` is the link id the athlete shared.
// Public pages sit outside DataProviders, so this route mounts the public ports itself.
function RaceFollowerRoute() {
  const linkId = useSearchParams().get("t") ?? "";
  const ports = useMemo(() => createRaceDayPublicPorts(firebaseApp()), []);
  return (
    <RaceDayProvider ports={ports}>
      <RaceFollowerView linkId={linkId} />
    </RaceDayProvider>
  );
}

export default function Page() {
  return (
    <>
      <SiteHeader />
      <Suspense fallback={null}>
        <RaceFollowerRoute />
      </Suspense>
    </>
  );
}
