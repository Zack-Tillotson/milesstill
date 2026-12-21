"use client";

import { createContext, useContext, type ReactNode } from "react";
import type { MessagingPorts } from "./ports";

const MessagingContext = createContext<MessagingPorts | null>(null);

/** Provides the messaging ports to every view below it. The app passes the Firebase ports; Storybook passes memory ones. */
export function MessagingProvider({ ports, children }: { ports: MessagingPorts; children: ReactNode }) {
  return <MessagingContext.Provider value={ports}>{children}</MessagingContext.Provider>;
}

export function useMessagingPorts(): MessagingPorts {
  const ports = useContext(MessagingContext);
  if (!ports) throw new Error("useMessagingPorts must be used inside MessagingProvider.");
  return ports;
}
