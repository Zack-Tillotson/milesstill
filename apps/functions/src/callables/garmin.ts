// Garmin callables (contract: packages/garmin/src/contracts.ts). The key is never logged or returned.
import { nextGarminState, type GarminCallables, type GarminStatus } from "@milestill/garmin";
import { garminStatusPath, privateGarminPath } from "@milestill/firebase/paths";
import { callableDefiner } from "../lib/callable";
import { clean, uidOf } from "../lib/accounts";
import { sealGarminKey } from "../lib/garminCrypto";
import * as v from "../lib/validate";
import type { GarminKeyRecord } from "../model/garmin";
import { access } from "../policy";

const define = callableDefiner<GarminCallables>();

export const connectGarmin = define("connectGarmin", {
  access: access.connectGarmin,
  parse: (data) => ({ apiKey: v.requireString(v.requireObject(data), "apiKey", { max: 500 }) }),
  run: async ({ apiKey }, caller, deps) => {
    const athleteId = uidOf(caller);
    // The key is encrypted before anything is written, and the plain text is not kept after this call.
    // Checking it against Garmin is the import's job, not this call's (A11).
    const sealed = sealGarminKey(apiKey.trim(), athleteId, deps.garminDataKey());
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
