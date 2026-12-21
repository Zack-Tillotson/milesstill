// Identity callables (contract: packages/identity/src/contracts.ts).
import { ROLES, type IdentityCallables } from "@milestill/identity";
import { callableDefiner } from "../lib/callable";
import * as v from "../lib/validate";
import { access } from "../policy";

const define = callableDefiner<IdentityCallables>();

export const submitApplication = define("submitApplication", {
  access: access.submitApplication,
  parse: (data) => {
    const input = v.requireObject(data);
    return { reason: v.requireString(input, "reason", { max: 1000 }) };
  },
});

export const decideApplication = define("decideApplication", {
  access: access.decideApplication,
  parse: (data) => {
    const input = v.requireObject(data);
    return {
      uid: v.requireId(input, "uid"),
      decision: v.requireEnum(input, "decision", ["approved", "rejected"] as const),
      note: v.optionalString(input, "note", { max: 500 }),
    };
  },
});

export const setRoles = define("setRoles", {
  access: access.setRoles,
  parse: (data) => {
    const input = v.requireObject(data);
    return {
      uid: v.requireId(input, "uid"),
      roles: v.requireArray(input, "roles", { max: ROLES.length }, (role) => v.requireEnum({ role }, "role", ROLES)),
    };
  },
});

export const setStatus = define("setStatus", {
  access: access.setStatus,
  parse: (data) => {
    const input = v.requireObject(data);
    return {
      uid: v.requireId(input, "uid"),
      status: v.requireEnum(input, "status", ["active", "suspended"] as const),
    };
  },
});
