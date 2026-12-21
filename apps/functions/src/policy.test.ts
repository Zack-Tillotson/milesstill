import { describe, expect, it } from "vitest";
import { coachingCallableNames } from "@milestill/coaching";
import { garminCallableNames } from "@milestill/garmin";
import { identityCallableNames } from "@milestill/identity";
import { raceDayCallableNames } from "@milestill/race-day";
import { trainingCallableNames } from "@milestill/training";
import { access } from "./policy";
import * as functions from "./index";

const allNames = [
  ...identityCallableNames,
  ...coachingCallableNames,
  ...trainingCallableNames,
  ...garminCallableNames,
  ...raceDayCallableNames,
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

  it("export nothing that is not a contract callable", () => {
    expect(Object.keys(functions).sort()).toEqual([...allNames].sort());
  });
});
