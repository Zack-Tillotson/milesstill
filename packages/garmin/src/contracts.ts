// Callable contracts for Garmin (apps/functions implements them, packages/firebase calls them).
// Both are athlete-only. The key is sent over HTTPS and must never be logged or returned.
import type { GarminStatus } from "./model/records";

export type GarminCallables = {
  /** Athlete. Validates the Personal API key, encrypts it into `private/garmin/{athleteId}`, and returns the status. */
  connectGarmin: { input: { apiKey: string }; output: { status: GarminStatus } };
  /** Athlete. Deletes the stored key and stops imports. Returns the status (disconnected). */
  disconnectGarmin: { input: Record<string, never>; output: { status: GarminStatus } };
};

export const garminCallableNames = ["connectGarmin", "disconnectGarmin"] as const satisfies readonly (keyof GarminCallables)[];
