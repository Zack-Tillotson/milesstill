import { describe, expect, it } from "vitest";
import {
  canPostRaceComment,
  type CheckIn,
  isRaceLinkLive,
  isValidRaceComment,
  mergeRaceSettings,
  projectPublicRace,
  raceDeactivationAt,
  type Race,
  type RaceComment,
} from "./records";

const race: Race = {
  name: "Berlin Marathon",
  date: "2027-09-26",
  notes: "Start slow. Gels at 30 and 35.",
  linkId: "link-live",
  shareFields: { notes: true, checkIns: true },
  commentsEnabled: true,
  active: true,
  deactivatesAt: raceDeactivationAt("2027-09-26"),
  createdAt: 1,
  updatedAt: 1,
};
const checkIns: CheckIn[] = [{ id: "c1", time: 1000, note: "10 km, on pace", position: { lat: 52.5, lng: 13.4 }, source: "manual" }];
const comments: RaceComment[] = [
  { id: "m1", authorName: "Sam", text: "Go Alex", status: "visible", createdAt: 5 },
  { id: "m2", authorName: "Spam", text: "buy", status: "hidden", createdAt: 6 },
  { id: "m3", authorName: "Gone", text: "x", status: "deleted", createdAt: 7 },
];

describe("raceDeactivationAt", () => {
  it("is the start of the day after the date one month later", () => {
    expect(raceDeactivationAt("2027-09-26")).toBe(Date.UTC(2027, 9, 27));
  });

  it("clamps the day when the next month is shorter", () => {
    expect(raceDeactivationAt("2027-01-31")).toBe(Date.UTC(2027, 2, 1));
    expect(raceDeactivationAt("2028-01-31")).toBe(Date.UTC(2028, 2, 1));
  });

  it("crosses a year end", () => {
    expect(raceDeactivationAt("2026-12-20")).toBe(Date.UTC(2027, 0, 21));
  });
});

describe("isRaceLinkLive", () => {
  it("is live while active and before the deactivation time", () => {
    expect(isRaceLinkLive(race, race.deactivatesAt - 1)).toBe(true);
  });

  it("is not live once the deactivation time has passed, or when deactivated", () => {
    expect(isRaceLinkLive(race, race.deactivatesAt)).toBe(false);
    expect(isRaceLinkLive({ ...race, active: false }, 0)).toBe(false);
  });
});

describe("canPostRaceComment", () => {
  it("needs a live link and commenting turned on", () => {
    expect(canPostRaceComment(race, 0)).toBe(true);
    expect(canPostRaceComment({ ...race, commentsEnabled: false }, 0)).toBe(false);
    expect(canPostRaceComment(race, race.deactivatesAt)).toBe(false);
  });
});

describe("isValidRaceComment", () => {
  it("needs a name and a comment", () => {
    expect(isValidRaceComment("Sam", "Go Alex")).toBe(true);
    expect(isValidRaceComment("  ", "Go Alex")).toBe(false);
    expect(isValidRaceComment("Sam", "   ")).toBe(false);
    expect(isValidRaceComment("Sam", "x".repeat(1001))).toBe(false);
    expect(isValidRaceComment("n".repeat(61), "hi")).toBe(false);
  });
});

describe("projectPublicRace", () => {
  it("shows the shared fields, visible comments, and no internal ids", () => {
    const view = projectPublicRace(race, checkIns, comments);
    expect(view).toEqual({
      name: "Berlin Marathon",
      date: "2027-09-26",
      notes: "Start slow. Gels at 30 and 35.",
      commentsEnabled: true,
      checkIns: [{ id: "c1", time: 1000, note: "10 km, on pace", position: { lat: 52.5, lng: 13.4 } }],
      comments: [{ id: "m1", authorName: "Sam", text: "Go Alex", createdAt: 5 }],
    });
    const json = JSON.stringify(view);
    expect(json).not.toContain("ath1");
    expect(json).not.toContain(race.linkId);
    expect(json).not.toContain("deactivatesAt");
  });

  it("hides notes and check-ins the owner did not share", () => {
    const view = projectPublicRace({ ...race, shareFields: { notes: false, checkIns: false } }, checkIns, comments);
    expect(view.notes).toBeUndefined();
    expect(view.checkIns).toEqual([]);
  });

  it("omits the position of a check-in that has none", () => {
    const view = projectPublicRace(race, [{ id: "c2", time: 2, note: "ok", source: "manual" }], []);
    expect(view.checkIns[0]).toEqual({ id: "c2", time: 2, note: "ok" });
  });
});

describe("projectPublicRace check-in position text", () => {
  it("shows the place the owner typed, and leaves it out when there is none", () => {
    const view = projectPublicRace(race, [{ id: "c3", time: 3, note: "Half way", place: "Mile 13", source: "manual" }], []);
    expect(view.checkIns).toEqual([{ id: "c3", time: 3, note: "Half way", place: "Mile 13" }]);
    expect(projectPublicRace(race, [{ id: "c4", time: 4, note: "ok", source: "manual" }], []).checkIns[0]).not.toHaveProperty("place");
  });
});

describe("projectPublicRace race settings", () => {
  it("shows followers the race's unit and distance, but not the goal pace", () => {
    const shared = projectPublicRace({ ...race, units: "km", goalDistanceMetres: 42_195, goalPaceSecondsPerKm: 312 }, [], []);
    expect(shared).toMatchObject({ units: "km", goalDistanceMetres: 42_195 });
    expect(shared).not.toHaveProperty("goalPaceSecondsPerKm");
  });

  it("leaves the unit off when the owner did not choose one", () => {
    expect(projectPublicRace(race, [], [])).not.toHaveProperty("units");
  });
});

describe("mergeRaceSettings", () => {
  const stored = { units: "mi" as const, goalDistanceMetres: 10_000, goalPaceSecondsPerKm: 300 };

  it("keeps a setting that was left out, and changes one that was given", () => {
    expect(mergeRaceSettings(stored, {})).toEqual(stored);
    expect(mergeRaceSettings(stored, { units: "km" })).toEqual({ ...stored, units: "km" });
  });

  it("clears a setting sent as null", () => {
    expect(mergeRaceSettings(stored, { units: null, goalPaceSecondsPerKm: null })).toEqual({
      units: undefined,
      goalDistanceMetres: 10_000,
      goalPaceSecondsPerKm: undefined,
    });
  });

  it("has nothing to keep for a new race", () => {
    expect(mergeRaceSettings(undefined, {})).toEqual({ units: undefined, goalDistanceMetres: undefined, goalPaceSecondsPerKm: undefined });
  });
});
