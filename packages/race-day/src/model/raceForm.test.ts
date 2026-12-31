import { describe, expect, it } from "vitest";
import { draftFromRace, MAX_RACE_NAME_LENGTH, MAX_RACE_NOTES_LENGTH, newRaceDraft, validateRaceDraft } from "./raceForm";
import { raceDeactivationAt, type Race } from "./records";

const valid = { ...newRaceDraft(), name: "  Coastal Marathon ", date: "2027-10-10", notes: "  Gels at 30 km  " };

describe("newRaceDraft", () => {
  it("shares nothing with followers, and starts with comments and the link on", () => {
    expect(newRaceDraft()).toEqual({
      name: "",
      date: "",
      notes: "",
      units: null,
      goalDistanceMetres: null,
      goalPaceSecondsPerKm: null,
      shareNotes: false,
      shareCheckIns: false,
      commentsEnabled: true,
      active: true,
    });
  });
});

describe("validateRaceDraft", () => {
  it("builds the save input with trimmed text and the sharing choices", () => {
    expect(validateRaceDraft({ ...valid, shareNotes: true })).toEqual({
      ok: true,
      value: {
        name: "Coastal Marathon",
        date: "2027-10-10",
        notes: "Gels at 30 km",
        units: null,
        goalDistanceMetres: null,
        goalPaceSecondsPerKm: null,
        shareFields: { notes: true, checkIns: false },
        commentsEnabled: true,
        active: true,
      },
    });
  });

  it("sends the race's unit, distance and goal pace, and clears them with null", () => {
    const draft = { ...valid, units: "mi" as const, goalDistanceMetres: 42_195, goalPaceSecondsPerKm: 312 };
    expect(validateRaceDraft(draft)).toMatchObject({ ok: true, value: { units: "mi", goalDistanceMetres: 42_195, goalPaceSecondsPerKm: 312 } });
    expect(validateRaceDraft(valid)).toMatchObject({ ok: true, value: { units: null, goalDistanceMetres: null, goalPaceSecondsPerKm: null } });
  });

  it("refuses a distance or a pace of zero or less", () => {
    expect(validateRaceDraft({ ...valid, goalDistanceMetres: 0 })).toEqual({
      ok: false,
      errors: { goalDistance: "Enter a distance above zero, or leave it empty." },
    });
    expect(validateRaceDraft({ ...valid, goalPaceSecondsPerKm: -5 })).toEqual({
      ok: false,
      errors: { goalPace: "Enter a pace above zero, or leave it empty." },
    });
  });

  it("needs a name and a real date", () => {
    expect(validateRaceDraft({ ...valid, name: " " })).toEqual({ ok: false, errors: { name: "Enter the race name." } });
    expect(validateRaceDraft({ ...valid, date: "2027-02-30" })).toEqual({ ok: false, errors: { date: "Enter the race date." } });
  });

  it("limits the name and the notes", () => {
    expect(validateRaceDraft({ ...valid, name: "n".repeat(MAX_RACE_NAME_LENGTH + 1) })).toEqual({
      ok: false,
      errors: { name: "Use 120 characters or fewer." },
    });
    expect(validateRaceDraft({ ...valid, notes: "x".repeat(MAX_RACE_NOTES_LENGTH + 1) })).toEqual({
      ok: false,
      errors: { notes: "Use 2000 characters or fewer." },
    });
  });
});

describe("draftFromRace", () => {
  it("reads the race back into the form, with blank notes when there are none", () => {
    const race: Race = {
      name: "Ridge",
      date: "2027-03-01",
      linkId: "link",
      shareFields: { notes: false, checkIns: true },
      commentsEnabled: false,
      active: false,
      deactivatesAt: raceDeactivationAt("2027-03-01"),
      createdAt: 1,
      updatedAt: 1,
    };
    expect(draftFromRace(race)).toEqual({
      name: "Ridge",
      date: "2027-03-01",
      notes: "",
      units: null,
      goalDistanceMetres: null,
      goalPaceSecondsPerKm: null,
      shareNotes: false,
      shareCheckIns: true,
      commentsEnabled: false,
      active: false,
    });
  });

  it("reads the race's unit and goals back into the form", () => {
    const race: Race = {
      name: "Ridge",
      date: "2027-03-01",
      linkId: "link",
      units: "km",
      goalDistanceMetres: 21_097.5,
      goalPaceSecondsPerKm: 300,
      shareFields: { notes: false, checkIns: false },
      commentsEnabled: true,
      active: true,
      deactivatesAt: raceDeactivationAt("2027-03-01"),
      createdAt: 1,
      updatedAt: 1,
    };
    expect(draftFromRace(race)).toMatchObject({ units: "km", goalDistanceMetres: 21_097.5, goalPaceSecondsPerKm: 300 });
  });
});
