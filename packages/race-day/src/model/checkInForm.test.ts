import { describe, expect, it } from "vitest";
import { MAX_CHECK_IN_NOTE_LENGTH, MAX_CHECK_IN_PLACE_LENGTH, newCheckInDraft, parseCheckInTime, validateCheckInDraft } from "./checkInForm";

const now = new Date(2027, 8, 26, 10, 42, 15).getTime();

describe("parseCheckInTime", () => {
  it("uses now when the time is left blank", () => {
    expect(parseCheckInTime("", now)).toEqual({ ok: true, time: now });
    expect(parseCheckInTime("   ", now)).toEqual({ ok: true, time: now });
  });

  it("reads a local date and time", () => {
    expect(parseCheckInTime("2027-09-26T09:30", now)).toEqual({ ok: true, time: new Date(2027, 8, 26, 9, 30).getTime() });
  });

  it("accepts seconds, as a datetime-local input can give them", () => {
    expect(parseCheckInTime("2027-09-26T09:30:45", now)).toEqual({ ok: true, time: new Date(2027, 8, 26, 9, 30, 45).getTime() });
  });

  it("rejects text that is not a date and time", () => {
    expect(parseCheckInTime("tomorrow", now)).toEqual({ ok: false, error: "Enter the time as a date and time." });
    expect(parseCheckInTime("2027-09-26", now)).toEqual({ ok: false, error: "Enter the time as a date and time." });
  });

  it("rejects a date that does not exist, rather than rolling it over", () => {
    expect(parseCheckInTime("2027-02-30T10:00", now)).toEqual({ ok: false, error: "Enter a real date and time." });
    expect(parseCheckInTime("2027-09-26T25:00", now)).toEqual({ ok: false, error: "Enter a real date and time." });
  });

  it("refuses a check-in later than now, allowing a minute for clock drift", () => {
    expect(parseCheckInTime("2027-09-26T10:43", now)).toEqual({ ok: true, time: new Date(2027, 8, 26, 10, 43).getTime() });
    expect(parseCheckInTime("2027-09-26T10:45", now)).toEqual({ ok: false, error: "A check-in cannot be later than now." });
  });
});

describe("validateCheckInDraft", () => {
  const draft = (overrides: Partial<{ time: string; note: string; place: string }> = {}) => ({
    time: "2027-09-26T09:30",
    note: "10 km, on pace",
    place: "",
    ...overrides,
  });

  it("builds the check-in with the time in milliseconds and no empty position", () => {
    expect(validateCheckInDraft(draft(), now)).toEqual({
      ok: true,
      value: { time: new Date(2027, 8, 26, 9, 30).getTime(), note: "10 km, on pace" },
    });
  });

  it("keeps the position text when there is one, trimmed", () => {
    const result = validateCheckInDraft(draft({ place: "  Mile 18 " }), now);
    expect(result).toMatchObject({ ok: true, value: { place: "Mile 18" } });
  });

  it("needs a note", () => {
    expect(validateCheckInDraft(draft({ note: "  " }), now)).toEqual({
      ok: false,
      errors: { note: "Write what is happening, for example 10 km, on pace." },
    });
  });

  it("limits the note and the position", () => {
    const longNote = validateCheckInDraft(draft({ note: "x".repeat(MAX_CHECK_IN_NOTE_LENGTH + 1) }), now);
    expect(longNote).toEqual({ ok: false, errors: { note: "Use 280 characters or fewer." } });
    const longPlace = validateCheckInDraft(draft({ place: "x".repeat(MAX_CHECK_IN_PLACE_LENGTH + 1) }), now);
    expect(longPlace).toEqual({ ok: false, errors: { place: "Use 80 characters or fewer." } });
  });

  it("reports a bad time next to any other problem", () => {
    const result = validateCheckInDraft(draft({ time: "2027-09-26T23:00", note: "" }), now);
    expect(result.ok).toBe(false);
    if (!result.ok) expect(Object.keys(result.errors).sort()).toEqual(["note", "time"]);
  });

  it("starts a new form with the time set to now", () => {
    expect(newCheckInDraft(now)).toEqual({ time: "2027-09-26T10:42", note: "", place: "" });
  });
});
