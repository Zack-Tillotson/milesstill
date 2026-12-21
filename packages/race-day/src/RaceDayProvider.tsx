"use client";

import { createContext, useContext, type ReactNode } from "react";
import type { RaceDayPorts, RaceFollowerPort } from "./ports";

// The athlete's pages need both ports (createRaceDayPorts). The public follower page needs only the follower port
// (createRaceDayPublicPorts), because it sits outside the signed-in data providers.
type ProvidedPorts = Partial<RaceDayPorts>;

const RaceDayContext = createContext<ProvidedPorts | null>(null);

export function RaceDayProvider({ ports, children }: { ports: ProvidedPorts; children: ReactNode }) {
  return <RaceDayContext.Provider value={ports}>{children}</RaceDayContext.Provider>;
}

function useProvidedPorts(): ProvidedPorts {
  const ports = useContext(RaceDayContext);
  if (!ports) throw new Error("Race Day views must be inside RaceDayProvider.");
  return ports;
}

/** Both athlete ports. Throws when the provider was given only the public ones. */
export function useRaceDayPorts(): RaceDayPorts {
  const ports = useProvidedPorts();
  if (!ports.events || !ports.follower) {
    throw new Error("The athlete's Race Day ports are not provided. Mount RaceDayProvider with createRaceDayPorts(deps).");
  }
  return { events: ports.events, follower: ports.follower };
}

/** The follower port only. Works with both the athlete's ports and the public ones. */
export function useRaceFollowerPort(): RaceFollowerPort {
  const ports = useProvidedPorts();
  if (!ports.follower) throw new Error("The Race Day follower port is not provided. Mount RaceDayProvider with the ports.");
  return ports.follower;
}
