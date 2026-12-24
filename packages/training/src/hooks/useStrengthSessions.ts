"use client";

import { useTrainingPorts } from "../TrainingProvider";
import type { StrengthSession } from "../model/records";
import { useLiveValue, type DataState } from "./useData";

/**
 * Strength sessions are an extra beside the runs (D-123). When they cannot be read, for example while the database rules
 * that allow them are not deployed yet, the page still shows the runs: a failed read counts as no sessions, never as an
 * error. Pure, so it is tested without a browser.
 */
export function optionalSessions(state: Pick<DataState<StrengthSession[]>, "data" | "error" | "loading">): {
  sessions: StrengthSession[];
  loading: boolean;
} {
  if (state.error) return { sessions: [], loading: false };
  return { sessions: state.data ?? [], loading: state.loading };
}

/** The athlete's strength sessions from `from` to `to`, live. A null range reads nothing. See `optionalSessions`. */
export function useStrengthSessions(athleteId: string, range: { from: string; to: string } | null, scope: string) {
  const ports = useTrainingPorts();
  const state = useLiveValue<StrengthSession[]>(
    (onData, onError) => (range ? ports.strength.subscribe(athleteId, range.from, range.to, onData, onError) : () => undefined),
    range ? `strength|${scope}|${athleteId}|${range.from}|${range.to}` : null,
  );
  return optionalSessions(state);
}
