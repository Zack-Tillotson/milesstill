"use client";

import { useEffect, useState, type ReactNode } from "react";
import { createCoachingPublicPorts } from "@milestill/firebase";
import { CoachingProvider, type CoachingPorts } from "@milestill/coaching";
import { LoadingState } from "@milestill/core";
import { firebaseApp } from "../../app/firebase";

// Gives the public pages (no signed-in user) the coaching ports. The ports are built after mount, so the
// static build never reads the Firebase configuration during prerender. Signed-in pages get their ports
// from DataProviders instead.
export function PublicCoachingProvider({ children }: { children: ReactNode }) {
  const [ports, setPorts] = useState<CoachingPorts | null>(null);
  useEffect(() => {
    setPorts(createCoachingPublicPorts(firebaseApp()));
  }, []);
  if (!ports) return <LoadingState />;
  return <CoachingProvider ports={ports}>{children}</CoachingProvider>;
}
