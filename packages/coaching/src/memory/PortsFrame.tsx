"use client";

import { useState, type ReactNode } from "react";
import { CoachingProvider } from "../CoachingProvider";
import { createMemoryCoachingPorts, type CoachingSeed } from "./index";

/** Gives a story its own in-memory ports, built once from the seed. Used by stories only. */
export function PortsFrame({ seed, children }: { seed?: CoachingSeed; children: ReactNode }) {
  const [ports] = useState(() => createMemoryCoachingPorts(seed));
  return <CoachingProvider ports={ports}>{children}</CoachingProvider>;
}
