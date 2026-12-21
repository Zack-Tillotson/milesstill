"use client";

import { createContext, useContext, type ReactNode } from "react";
import type { CoachingPorts } from "./ports";

const CoachingContext = createContext<CoachingPorts | null>(null);

/** Provides the coaching ports to the views below. Stories use the in-memory ports; the app uses the Firebase ones. */
export function CoachingProvider({ ports, children }: { ports: CoachingPorts; children: ReactNode }) {
  return <CoachingContext.Provider value={ports}>{children}</CoachingContext.Provider>;
}

export function useCoachingPorts(): CoachingPorts {
  const ports = useContext(CoachingContext);
  if (!ports) throw new Error("useCoachingPorts must be used inside CoachingProvider.");
  return ports;
}
