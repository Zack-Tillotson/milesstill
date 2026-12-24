import { describe, expect, it } from "vitest";
import { coachingCallableNames } from "@milesstill/coaching";
import { garminCallableNames } from "@milesstill/garmin";
import { identityCallableNames } from "@milesstill/identity";
import { mediaCallableNames } from "@milesstill/media";
import { raceDayCallableNames } from "@milesstill/race-day";
import { trainingCallableNames } from "@milesstill/training";
import { access } from "./policy";
import * as functions from "./index";

const allNames = [
  ...identityCallableNames,
  ...coachingCallableNames,
  ...trainingCallableNames,
  ...garminCallableNames,
  ...raceDayCallableNames,
  ...mediaCallableNames,
];

/** Database triggers and the scheduled import. They run on events, not on a client's call, so they have no access rule. */
const BACKGROUND = [
  "importGarminActivities",
  "notifyOnComment",
  "notifyOnInjuryUpdate",
  "notifyOnMessage",
  "notifyOnNote",
  "refreshSummaryOnComment",
  "refreshSummaryOnInjury",
  "refreshSummaryOnLog",
  "refreshSummaryOnMessage",
  "refreshSummaryOnRelationship",
  "refreshSummaryOnStrength",
  "refreshSummaryOnWorkout",
];

describe("callable access policy", () => {
  it("has a rule for every callable in every contract, and no others", () => {
    expect(Object.keys(access).sort()).toEqual([...allNames].sort());
  });

  it("makes exactly the three follower and invitee callables public", () => {
    const publicNames = Object.entries(access)
      .filter(([, rule]) => rule === "public")
      .map(([name]) => name)
      .sort();
    expect(publicNames).toEqual(["getInvitationPreview", "getRacePublic", "postRaceComment"]);
  });
});

describe("function exports", () => {
  it("export a handler for every callable in the contracts", () => {
    for (const name of allNames) {
      expect(functions).toHaveProperty(name);
    }
  });

  it("export nothing that is not a contract callable or a background function", () => {
    expect(Object.keys(functions).sort()).toEqual([...allNames, ...BACKGROUND, "api"].sort());
  });

  it("export the triggers and the scheduled import, which have no access rule (they are not callables)", () => {
    for (const name of BACKGROUND) expect(access).not.toHaveProperty(name);
  });
});
