// Garmin callables (contract: packages/garmin/src/contracts.ts). The key is never logged or returned.
import type { GarminCallables } from "@milesstill/garmin/contracts";
import { nextGarminState, type GarminStatus } from "@milesstill/garmin/model/records";
import { GarminAuthError, GarminError, GarminRateLimitError } from "@milesstill/garmin/client";
import { garminStatusPath, privateGarminPath } from "@milesstill/firebase/paths";
import { callableDefiner } from "../lib/callable";
import { clean, uidOf } from "../lib/accounts";
import { GARMIN_OWNER_ONLY_MESSAGE, garminConnectAllowed } from "../lib/garminAccess";
import type { Deps } from "../lib/deps";
import { invalidArgument, permissionDenied, resourceExhausted, unavailable } from "../lib/errors";
import { sealGarminKey } from "../lib/garminCrypto";
import * as v from "../lib/validate";
import type { GarminKeyRecord } from "../model/garmin";
import { access } from "../policy";

const define = callableDefiner<GarminCallables>();

/**
 * Checks the key with Garmin before anything is stored (FR-014). A refused key, a rate limit, and an unreachable
 * Garmin each give their own error. The key is never in the message.
 */
export async function checkKeyWithGarmin(deps: Pick<Deps, "garmin">, apiKey: string): Promise<void> {
  try {
    await deps.garmin.getToken(apiKey);
  } catch (error) {
    if (error instanceof GarminAuthError) throw invalidArgument("That key was not accepted by Garmin.");
    if (error instanceof GarminRateLimitError) throw resourceExhausted("Garmin is limiting requests. Try again later.");
    if (error instanceof GarminError) throw unavailable("Garmin could not be reached. Try again.");
    throw error;
  }
}

export const connectGarmin = define("connectGarmin", {
  access: access.connectGarmin,
  parse: (data) => ({ apiKey: v.requireString(v.requireObject(data), "apiKey", { max: 500 }) }),
  run: async ({ apiKey }, caller, deps) => {
    const athleteId = uidOf(caller);
    // Only the owner's athlete account connects in the MVP (PRD section 8).
    if (!garminConnectAllowed(athleteId, process.env)) throw permissionDenied(GARMIN_OWNER_ONLY_MESSAGE);
    const key = apiKey.trim();
    await checkKeyWithGarmin(deps, key);
    // The key is encrypted before anything is written, and the plain text is not kept after this call.
    const sealed = sealGarminKey(key, athleteId, deps.garminDataKey());
    const now = deps.now();

    const existingKey = (await deps.db.ref(privateGarminPath(athleteId)).get()).val() as GarminKeyRecord | null;
    const record: GarminKeyRecord = { athleteId, version: 1, ...sealed, createdAt: existingKey?.createdAt ?? now, updatedAt: now };

    const current = (await deps.db.ref(garminStatusPath(athleteId)).get()).val() as GarminStatus | null;
    // A new key starts a fresh connection. Earlier failures are not carried over.
    const status: GarminStatus = clean({
      athleteId,
      state: nextGarminState(current?.state ?? "disconnected", "connect"),
      lastImportAt: current?.lastImportAt,
    });
    await deps.db.ref().update(clean({ [privateGarminPath(athleteId)]: record, [garminStatusPath(athleteId)]: status }));
    return { status };
  },
});

export const disconnectGarmin = define("disconnectGarmin", {
  access: access.disconnectGarmin,
  parse: (data) => {
    v.requireNoInput(data);
    return {};
  },
  run: async (_input, caller, deps) => {
    const athleteId = uidOf(caller);
    const current = (await deps.db.ref(garminStatusPath(athleteId)).get()).val() as GarminStatus | null;
    const status: GarminStatus = clean({
      athleteId,
      state: nextGarminState(current?.state ?? "disconnected", "disconnect"),
      lastImportAt: current?.lastImportAt,
    });
    // The encrypted key is deleted in the same update that records the disconnect.
    await deps.db.ref().update({ [privateGarminPath(athleteId)]: null, [garminStatusPath(athleteId)]: status });
    return { status };
  },
});
