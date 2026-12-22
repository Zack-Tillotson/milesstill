"use client";

import { createContext, useContext, type ReactNode } from "react";
import type { IdentityPorts } from "./ports";

const IdentityPortsContext = createContext<IdentityPorts | null>(null);

// Gives the identity views their ports. The app mounts it with the Firebase adapter; Storybook with the in-memory one.
export function IdentityProvider({ ports, children }: { ports: IdentityPorts; children: ReactNode }) {
  return <IdentityPortsContext.Provider value={ports}>{children}</IdentityPortsContext.Provider>;
}

export function useIdentityPorts(): IdentityPorts {
  const ports = useContext(IdentityPortsContext);
  if (!ports) throw new Error("useIdentityPorts must be used inside IdentityProvider.");
  return ports;
}

/** The ports when a provider is mounted, and null outside one. For code that must also work on a public page. */
export function useOptionalIdentityPorts(): IdentityPorts | null {
  return useContext(IdentityPortsContext);
}
