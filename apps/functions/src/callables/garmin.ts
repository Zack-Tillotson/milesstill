// Garmin callables (contract: packages/garmin/src/contracts.ts). The key is never logged or returned.
import type { GarminCallables } from "@milestill/garmin";
import { callableDefiner } from "../lib/callable";
import * as v from "../lib/validate";
import { access } from "../policy";

const define = callableDefiner<GarminCallables>();

export const connectGarmin = define("connectGarmin", {
  access: access.connectGarmin,
  parse: (data) => ({ apiKey: v.requireString(v.requireObject(data), "apiKey", { max: 500 }) }),
});

export const disconnectGarmin = define("disconnectGarmin", {
  access: access.disconnectGarmin,
  parse: (data) => {
    v.requireNoInput(data);
    return {};
  },
});
