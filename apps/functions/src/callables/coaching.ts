// Coaching callables (contract: packages/coaching/src/contracts.ts).
import type { CoachingCallables } from "@milestill/coaching";
import { callableDefiner } from "../lib/callable";
import * as v from "../lib/validate";
import { access } from "../policy";

const define = callableDefiner<CoachingCallables>();

export const createInvitation = define("createInvitation", {
  access: access.createInvitation,
  parse: (data) => {
    const input = v.requireObject(data);
    return { athleteLabel: v.optionalString(input, "athleteLabel", { max: 100 }) };
  },
});

export const revokeInvitation = define("revokeInvitation", {
  access: access.revokeInvitation,
  parse: (data) => ({ invitationId: v.requireUuid(v.requireObject(data), "invitationId") }),
});

export const getInvitationPreview = define("getInvitationPreview", {
  access: access.getInvitationPreview,
  parse: (data) => ({ invitationId: v.requireUuid(v.requireObject(data), "invitationId") }),
});

export const acceptInvitation = define("acceptInvitation", {
  access: access.acceptInvitation,
  parse: (data) => ({ invitationId: v.requireUuid(v.requireObject(data), "invitationId") }),
});
