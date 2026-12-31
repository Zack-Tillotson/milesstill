"use client";

import { useEffect, useState } from "react";
import { useSession } from "@milesstill/identity";
import type { Race } from "../model/records";
import { useRaceDayPorts } from "../RaceDayProvider";

export type RaceState = {
  /** The owner's race. Undefined while it loads, and null when no race is saved yet. */
  race: Race | null | undefined;
  /** Set when the race did not load. */
  error: Error | null;
  /** Reads the race again after an error. */
  retry: () => void;
  /** Replaces the race with one the owner has just saved, so the page shows it without another read. */
  setRace: (race: Race) => void;
};

/** The signed-in owner's one race, read once. */
export function useRace(): RaceState {
  const { race: port } = useRaceDayPorts();
  const { uid } = useSession();
  const [state, setState] = useState<{ race?: Race | null; error: Error | null }>({ error: null });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let current = true;
    setState({ error: null });
    port.get(uid).then(
      (race) => {
        if (current) setState({ race, error: null });
      },
      (error: unknown) => {
        if (current) setState({ error: error instanceof Error ? error : new Error(String(error)) });
      },
    );
    return () => {
      current = false;
    };
  }, [port, uid, attempt]);

  return {
    race: state.race,
    error: state.error,
    retry: () => setAttempt((n) => n + 1),
    setRace: (race) => setState({ race, error: null }),
  };
}
