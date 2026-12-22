"use client";

import { useEffect, useState, type ReactNode } from "react";
import { createCoachingPublicPorts } from "@milesstill/firebase";
import { CoachingProvider, type CoachingPorts } from "@milesstill/coaching";
import { LoadingState } from "@milesstill/core";
import { firebaseApp } from "../../app/firebase";
import { useAuth } from "../auth/AuthProvider";
import { loadDemoCoachingPublic } from "../demo/ports";

// Gives the public pages (no signed-in user) the coaching ports. The ports are built after mount, so the
// static build never reads the Firebase configuration during prerender. In demo mode they are the demo data.
// Signed-in pages get their ports from DataProviders instead.
export function PublicCoachingProvider({ children }: { children: ReactNode }) {
  const { demoRole, demoReady } = useAuth();
  const [ports, setPorts] = useState<CoachingPorts | null>(null);
  useEffect(() => {
    if (!demoReady) return;
    let cancelled = false;
    if (demoRole !== null) {
      void loadDemoCoachingPublic().then((demo) => {
        if (!cancelled && demo) setPorts(demo);
      });
    } else {
      setPorts(createCoachingPublicPorts(firebaseApp()));
    }
    return () => {
      cancelled = true;
    };
  }, [demoReady, demoRole]);
  if (!ports) return <LoadingState />;
  return <CoachingProvider ports={ports}>{children}</CoachingProvider>;
}
