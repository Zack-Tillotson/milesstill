"use client";

import { useEffect, useState } from "react";
import { useCoachingPorts, type ClientSummary } from "@milesstill/coaching";

export type RosterState =
  | { status: "loading" }
  | { status: "error" }
  | { status: "ready"; athletes: ClientSummary[] };

/** The coach's roster (the athletes' dashboard summaries), live. The summary carries each athlete's name. */
export function useRoster(coachId: string): RosterState {
  const ports = useCoachingPorts();
  const [state, setState] = useState<RosterState>({ status: "loading" });
  useEffect(() => {
    setState({ status: "loading" });
    return ports.clients.subscribe(
      coachId,
      (athletes) => setState({ status: "ready", athletes }),
      () => setState({ status: "error" }),
    );
  }, [ports, coachId]);
  return state;
}
