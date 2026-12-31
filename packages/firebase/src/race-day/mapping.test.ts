import { describe, expect, it } from "vitest";
import { checkInsFromValue, commentsFromValue, raceFromValue } from "./mapping";

const raceRecord = (overrides: Record<string, unknown> = {}) => ({
  name: "Coastal Marathon",
  date: "2027-10-10",
  linkId: "6f1c2a3e-1111-4444-8888-aaaaaaaaaaaa",
  shareFields: { notes: true, checkIns: false },
  commentsEnabled: true,
  active: true,
  deactivatesAt: 1,
  createdAt: 5,
  updatedAt: 6,
  ...overrides,
});

describe("raceFromValue race settings", () => {
  it("reads the unit and the goals, and drops a unit that is not miles or kilometers", () => {
    const race = raceFromValue(raceRecord({ units: "km", goalDistanceMetres: 42_195, goalPaceSecondsPerKm: 312 }));
    expect(race).toMatchObject({ units: "km", goalDistanceMetres: 42_195, goalPaceSecondsPerKm: 312 });
    expect(raceFromValue(raceRecord({ units: "yards" }))).not.toHaveProperty("units");
  });

  it("leaves the settings off when none are stored", () => {
    const race = raceFromValue(raceRecord()) ?? {};
    expect(race).not.toHaveProperty("units");
    expect(race).not.toHaveProperty("goalDistanceMetres");
    expect(race).not.toHaveProperty("goalPaceSecondsPerKm");
  });
});

describe("raceFromValue", () => {
  it("reads the stored race, with its notes", () => {
    expect(raceFromValue(raceRecord({ notes: "Gels at 30" }))).toEqual({
      name: "Coastal Marathon",
      date: "2027-10-10",
      notes: "Gels at 30",
      linkId: "6f1c2a3e-1111-4444-8888-aaaaaaaaaaaa",
      shareFields: { notes: true, checkIns: false },
      commentsEnabled: true,
      active: true,
      deactivatesAt: 1,
      createdAt: 5,
      updatedAt: 6,
    });
  });

  it("drops the check-ins that sit under the race", () => {
    expect(raceFromValue({ ...raceRecord(), checkIns: { c1: { time: 1 } } })).not.toHaveProperty("checkIns");
  });

  it("returns null for no race, a bad date, a missing link, or a non-boolean switch", () => {
    expect(raceFromValue(null)).toBeNull();
    expect(raceFromValue(raceRecord({ date: "2027-02-30" }))).toBeNull();
    expect(raceFromValue(raceRecord({ linkId: undefined }))).toBeNull();
    expect(raceFromValue(raceRecord({ active: "yes" }))).toBeNull();
  });

  it("treats a missing sharing switch as off, so nothing is shared by mistake", () => {
    const race = raceFromValue(raceRecord({ shareFields: {} }));
    expect(race?.shareFields).toEqual({ notes: false, checkIns: false });
  });
});

describe("checkInsFromValue", () => {
  it("reads manual check-ins in time order, with the place when there is one", () => {
    const checkIns = checkInsFromValue({
      b: { time: 20, note: "Later", source: "manual" },
      a: { time: 10, note: "Earlier", place: "Mile 6", source: "manual" },
    });
    expect(checkIns).toEqual([
      { id: "a", time: 10, note: "Earlier", place: "Mile 6", source: "manual" },
      { id: "b", time: 20, note: "Later", source: "manual" },
    ]);
  });

  it("drops a check-in without a time or a note", () => {
    expect(checkInsFromValue({ x: { note: "no time" }, y: { time: 1 } })).toEqual([]);
  });
});

describe("commentsFromValue", () => {
  const comment = (status: unknown, createdAt = 1) => ({ authorName: "Sam", text: "Go", status, createdAt });

  it("keeps visible and hidden comments for the owner, and leaves out deleted ones", () => {
    const comments = commentsFromValue({
      c1: comment("visible", 3),
      c2: comment("hidden", 2),
      c3: comment("deleted", 1),
    });
    expect(comments.map((c) => [c.id, c.status])).toEqual([
      ["c2", "hidden"],
      ["c1", "visible"],
    ]);
  });

  it("drops a comment with an unknown status", () => {
    expect(commentsFromValue({ c1: comment("pending") })).toEqual([]);
  });
});
