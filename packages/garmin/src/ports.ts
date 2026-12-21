// The data the Garmin views need (docs/development/views-plan.md, V-23 and V-27). `packages/firebase` implements
// them with callables and the database. The in-memory versions in `memory/` serve tests and Storybook.
import type { GarminStatus } from "./model/records";

/** Connect and disconnect. Both are athlete-only callables: the server knows the caller, so no id is passed. */
export type GarminConnectionPort = {
  /** Validates the key, stores it encrypted, and returns the new status. The key is not kept by the caller. */
  connect(apiKey: string): Promise<GarminStatus>;
  /** Deletes the stored key and stops imports. Returns the new status (disconnected). */
  disconnect(): Promise<GarminStatus>;
};

/** Reads `garminStatus/{athleteId}`. Holds no secrets. The athlete and their coach may read it (D-076). */
export type GarminStatusPort = {
  /** Calls back with the status, or null when there is no record. Returns the unsubscribe function. */
  subscribeStatus(
    athleteId: string,
    onStatus: (status: GarminStatus | null) => void,
    onError?: (error: Error) => void,
  ): () => void;
};

export type GarminPorts = {
  connection: GarminConnectionPort;
  status: GarminStatusPort;
};
