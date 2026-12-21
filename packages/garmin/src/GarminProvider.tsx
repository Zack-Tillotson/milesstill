"use client";

import { createContext, useContext, type ReactNode } from "react";
import type { GarminPorts } from "./ports";

const GarminContext = createContext<GarminPorts | null>(null);

/** Provides the Garmin ports to the views below. The app mounts it with the Firebase adapter; Storybook with memory. */
export function GarminProvider({ ports, children }: { ports: GarminPorts; children: ReactNode }) {
  return <GarminContext.Provider value={ports}>{children}</GarminContext.Provider>;
}

export function useGarminPorts(): GarminPorts {
  const ports = useContext(GarminContext);
  if (!ports) throw new Error("useGarminPorts must be used inside GarminProvider.");
  return ports;
}
