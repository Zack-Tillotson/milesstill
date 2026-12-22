// The Firebase implementation of the Garmin ports (packages/garmin/src/ports.ts). Writes go through the
// athlete-only callables (connectGarmin, disconnectGarmin); the status is read from `garminStatus/{athleteId}`.
// The key never passes through this file except as the argument to connectGarmin, and nothing here keeps it.
import { onValue, ref } from "firebase/database";
import { parseGarminStatus, type GarminPorts } from "@milesstill/garmin";
import { callGarmin } from "../callables";
import { garminStatusPath } from "../paths";
import type { DataDeps } from "../data";

export function createGarminPorts(deps: DataDeps): GarminPorts {
  return {
    connection: {
      async connect(apiKey) {
        const result = await callGarmin(deps.app, "connectGarmin", { apiKey });
        return result.status;
      },
      async disconnect() {
        const result = await callGarmin(deps.app, "disconnectGarmin", {});
        return result.status;
      },
    },
    status: {
      subscribeStatus(athleteId, onStatus, onError) {
        return onValue(
          ref(deps.db, garminStatusPath(athleteId)),
          (snapshot) => {
            try {
              onStatus(parseGarminStatus(snapshot.val()));
            } catch (error) {
              onError?.(error instanceof Error ? error : new Error("Garmin status could not be read."));
            }
          },
          (error) => onError?.(error),
        );
      },
    },
  };
}
