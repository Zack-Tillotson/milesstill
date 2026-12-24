import { describe, expect, it } from "vitest";
import { editStrengthSession, newStrengthSession } from "./strengthLog";
import { STRENGTH_LIMITS, newManualStrengthSession, strengthDayStatus, validateStrengthInput } from "./strength";
import type { StrengthSession } from "./records";

const input = { date: "2027-01-06", durationSeconds: 2700 };

describe("validateStrengthInput", () => {
  it("needs only a time", () => {
    expect(validateStrengthInput(input)).toEqual({ ok: true });
    expect(validateStrengthInput({ ...input, name: "Legs", zone: 2, totalSets: 20, totalReps: 180 })).toEqual({ ok: true });
  });

  it("refuses a missing, zero or far too long time", () => {
    expect(validateStrengthInput({ ...input, durationSeconds: null })).toMatchObject({ ok: false, errors: { durationSeconds: "Enter how long the session lasted." } });
    expect(validateStrengthInput({ ...input, durationSeconds: 0 })).toMatchObject({ ok: false, errors: { durationSeconds: expect.any(String) } });
    expect(validateStrengthInput({ ...input, durationSeconds: STRENGTH_LIMITS.durationMax + 1 })).toMatchObject({ ok: false });
  });

  it("limits the name, the zone, and the sets and reps to whole numbers in range", () => {
    expect(validateStrengthInput({ ...input, name: "n".repeat(STRENGTH_LIMITS.nameMax + 1) })).toMatchObject({ ok: false, errors: { name: expect.any(String) } });
    expect(validateStrengthInput({ ...input, totalSets: 1.5 })).toMatchObject({ ok: false, errors: { totalSets: expect.any(String) } });
    expect(validateStrengthInput({ ...input, totalReps: -1 })).toMatchObject({ ok: false, errors: { totalReps: expect.any(String) } });
    expect(validateStrengthInput({ ...input, totalReps: STRENGTH_LIMITS.repsMax + 1 })).toMatchObject({ ok: false });
  });

  it("has no distance and no pace to check: a session is not a run", () => {
    const check = validateStrengthInput({ ...input, durationSeconds: 60 });
    expect(check).toEqual({ ok: true });
    expect(Object.keys(newManualStrengthSession(input, { id: "s", athleteId: "a" }, 1))).not.toContain("distanceMetres");
  });
});

describe("newManualStrengthSession", () => {
  it("builds a manual session and leaves empty optional fields out", () => {
    expect(newManualStrengthSession({ ...input, name: "  Legs ", zone: 2, totalSets: null }, { id: "s1", athleteId: "ath" }, 5)).toEqual({
      id: "s1",
      athleteId: "ath",
      date: "2027-01-06",
      source: "manual",
      durationSeconds: 2700,
      name: "Legs",
      zone: 2,
      createdAt: 5,
      updatedAt: 5,
    });
  });
});

describe("editStrengthSession", () => {
  const manual = (): StrengthSession => ({ ...newStrengthSession({ ...input, athleteId: "a", name: "Legs", totalSets: 10 }, "s1", 1) });

  it("changes the fields given, and clears an optional field sent as null", () => {
    const next = editStrengthSession(manual(), { durationSeconds: 3000, name: null, totalReps: 90 }, 9);
    expect(next).toMatchObject({ durationSeconds: 3000, totalReps: 90, totalSets: 10, updatedAt: 9, createdAt: 1 });
    expect(next).not.toHaveProperty("name");
  });

  it("can move a session to another day", () => {
    expect(editStrengthSession(manual(), { date: "2027-01-07" }, 9).date).toBe("2027-01-07");
  });

  it("never edits a Garmin session: it is changed in Garmin", () => {
    const garmin: StrengthSession = { ...manual(), source: "garmin", externalId: "9", activityTypeKey: "strength_training" };
    expect(() => editStrengthSession(garmin, { durationSeconds: 100 }, 9)).toThrow(/Garmin/);
  });
});

describe("strengthDayStatus", () => {
  const today = "2027-01-06";
  it("is done when a session is on the day, even a past or future one", () => {
    expect(strengthDayStatus("2027-01-04", [{ date: "2027-01-04" }], today)).toBe("done");
    expect(strengthDayStatus("2027-01-08", [{ date: "2027-01-08" }], today)).toBe("done");
  });

  it("is today, missed or planned with no session", () => {
    expect(strengthDayStatus(today, [], today)).toBe("today");
    expect(strengthDayStatus("2027-01-04", [], today)).toBe("missed");
    expect(strengthDayStatus("2027-01-08", [], today)).toBe("planned");
  });
});
