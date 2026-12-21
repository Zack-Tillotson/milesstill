// In-memory Garmin ports for tests and Storybook. They follow the real behaviour: connect stores no key, and
// subscribers hear about every change. Nothing here reaches a network or a database.
import type { GarminPorts } from "../ports";
import { nextGarminState, type GarminStatus } from "../model/records";

export type GarminMemorySeed = {
  /** The athlete that connect and disconnect act for. Defaults to DEMO_ATHLETE_ID. */
  athleteId?: string;
  /** The starting status. Null or absent means there is no record (not connected). */
  status?: GarminStatus | null;
  /** When set, connect() rejects with this message, as a refused key would. */
  connectError?: string;
  /** When set, a subscriber receives this error instead of a status. */
  statusError?: string;
};

export const DEMO_ATHLETE_ID = "athlete-alex";

type Listener = {
  athleteId: string;
  onStatus: (status: GarminStatus | null) => void;
  onError?: (error: Error) => void;
};

export function createMemoryGarminPorts(seed: GarminMemorySeed = {}): GarminPorts {
  const athleteId = seed.athleteId ?? DEMO_ATHLETE_ID;
  let status: GarminStatus | null = seed.status ?? null;
  const listeners = new Set<Listener>();

  const statusFor = (id: string) => (id === athleteId ? status : null);

  function publish(next: GarminStatus) {
    status = next;
    for (const listener of listeners) listener.onStatus(statusFor(listener.athleteId));
  }

  return {
    connection: {
      async connect(apiKey) {
        if (seed.connectError) throw new Error(seed.connectError);
        if (apiKey.trim().length === 0) throw new Error("Enter your Personal API key.");
        // The key is checked and then dropped. Nothing in this store keeps it.
        const next: GarminStatus = {
          athleteId,
          state: nextGarminState(status?.state ?? "disconnected", "connect"),
          ...(status?.lastImportAt !== undefined ? { lastImportAt: status.lastImportAt } : {}),
        };
        publish(next);
        return next;
      },
      async disconnect() {
        const next: GarminStatus = {
          athleteId,
          state: nextGarminState(status?.state ?? "disconnected", "disconnect"),
          ...(status?.lastImportAt !== undefined ? { lastImportAt: status.lastImportAt } : {}),
          ...(status?.lastFailureAt !== undefined ? { lastFailureAt: status.lastFailureAt } : {}),
          ...(status?.lastFailureReason !== undefined ? { lastFailureReason: status.lastFailureReason } : {}),
        };
        publish(next);
        return next;
      },
    },
    status: {
      subscribeStatus(subscribedAthleteId, onStatus, onError) {
        const listener: Listener = { athleteId: subscribedAthleteId, onStatus, onError };
        listeners.add(listener);
        if (seed.statusError) onError?.(new Error(seed.statusError));
        else onStatus(statusFor(subscribedAthleteId));
        return () => {
          listeners.delete(listener);
        };
      },
    },
  };
}
