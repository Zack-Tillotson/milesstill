"use client";

import { createContext, useContext, type ReactNode } from "react";
import type { WellbeingPorts } from "./ports";

const WellbeingContext = createContext<WellbeingPorts | null>(null);

/** Provides the wellbeing ports to every view below it. The app passes the Firebase ports; Storybook passes memory ones. */
export function WellbeingProvider({ ports, children }: { ports: WellbeingPorts; children: ReactNode }) {
  return <WellbeingContext.Provider value={ports}>{children}</WellbeingContext.Provider>;
}

export function useWellbeingPorts(): WellbeingPorts {
  const ports = useContext(WellbeingContext);
  if (!ports) throw new Error("useWellbeingPorts must be used inside WellbeingProvider.");
  return ports;
}
