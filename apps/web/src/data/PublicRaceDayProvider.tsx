"use client";

import { useEffect, useState, type ReactNode } from "react";
import { createRaceDayPublicPorts } from "@milesstill/firebase";
import { RaceDayProvider, type RaceDayPublicPorts } from "@milesstill/race-day";
import { LoadingState } from "@milesstill/core";
import { firebaseApp } from "../../app/firebase";
import { useAuth } from "../auth/AuthProvider";
import { loadDemoRaceDayPublic } from "../demo/ports";

// The follower's race page is public (PRD FR-011): no signed-in user. Its port is built after mount, as the
// coaching one is. In demo mode it reads the demo race.
export function PublicRaceDayProvider({ children }: { children: ReactNode }) {
  const { demoRole, demoReady } = useAuth();
  const [ports, setPorts] = useState<RaceDayPublicPorts | null>(null);
  useEffect(() => {
    if (!demoReady) return;
    let cancelled = false;
    if (demoRole !== null) {
      void loadDemoRaceDayPublic().then((demo) => {
        if (!cancelled && demo) setPorts(demo);
      });
    } else {
      setPorts(createRaceDayPublicPorts(firebaseApp()));
    }
    return () => {
      cancelled = true;
    };
  }, [demoReady, demoRole]);
  if (!ports) return <LoadingState />;
  return <RaceDayProvider ports={ports}>{children}</RaceDayProvider>;
}
