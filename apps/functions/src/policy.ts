// Who may call each callable (HLD section 8, ADR-008). One table for every domain. The `satisfies`
// clause fails to compile if a callable in any contract has no entry, or an entry names no callable.
import type { GarminCallables } from "@milesstill/garmin/contracts";
import type { IdentityCallables } from "@milesstill/identity";
import type { MediaCallables } from "@milesstill/media/contracts";
import type { RaceDayCallables } from "@milesstill/race-day/contracts";
import type { TrainingCallables } from "@milesstill/training/contracts";
import type { Access } from "./lib/auth";

export type CallableName =
  | keyof IdentityCallables
  | keyof TrainingCallables
  | keyof GarminCallables
  | keyof RaceDayCallables
  | keyof MediaCallables;

export const access = {
  // identity
  // Agent keys (D-124): an active athlete or coach makes and revokes their own.
  createAgentKey: ["athlete", "coach"],
  listAgentKeys: ["athlete", "coach"],
  revokeAgentKey: ["athlete", "coach"],
  // training
  savePlan: ["coach"],
  assignPlan: ["coach"],
  removePlan: ["coach"],
  deleteDraft: ["coach"],
  // garmin
  connectGarmin: ["athlete"],
  disconnectGarmin: ["athlete"],
  // media
  getAttachmentUrls: ["athlete", "coach"],
  // race-day
  saveRaceEvent: ["athlete"],
  setCommenting: ["athlete"],
  hideComment: ["athlete"],
  postRaceComment: "public",
  getRacePublic: "public",
} as const satisfies Record<CallableName, Access>;
