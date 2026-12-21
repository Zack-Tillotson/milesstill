"use client";

import { createContext, useContext, type ReactNode } from "react";
import type { TrainingPorts } from "./ports";

const TrainingContext = createContext<TrainingPorts | null>(null);

/** Gives the training views their data. The app passes the Firebase ports; Storybook passes the in-memory ones. */
export function TrainingProvider({ ports, children }: { ports: TrainingPorts; children: ReactNode }) {
  return <TrainingContext.Provider value={ports}>{children}</TrainingContext.Provider>;
}

export function useTrainingPorts(): TrainingPorts {
  const ports = useContext(TrainingContext);
  if (!ports) throw new Error("useTrainingPorts must be used inside TrainingProvider.");
  return ports;
}
