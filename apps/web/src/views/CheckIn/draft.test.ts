import { describe, expect, it } from "vitest";
import { changesFor, checkInErrors, draftFrom, hasCheckInErrors, type CheckInDraft } from "./draft";

const blank: CheckInDraft = { notes: { feeling: null, comment: "", attachments: [] }, drinks: "", pounds: "", ounces: "" };

describe("draftFrom", () => {
  it("starts a day with nothing stored as blank fields, not zeros", () => {
    expect(draftFrom({})).toEqual(blank);
  });

  it("starts from what is stored: the feeling and note, the drinks, and the weight in pounds and ounces", () => {
    const draft = draftFrom({ notes: { feeling: 7, comment: "Good long run" }, drinks: 2, kg: 78.0 });
    expect(draft.notes).toMatchObject({ feeling: 7, comment: "Good long run" });
    expect(draft.drinks).toBe("2");
    expect(draft.pounds).toBe("171");
    expect(draft.ounces).toBe("15");
  });
});

describe("checkInErrors", () => {
  it("has no errors for a blank day", () => {
    expect(hasCheckInErrors(checkInErrors(blank))).toBe(false);
  });

  it("says when the drinks are out of range, under the drinks", () => {
    const errors = checkInErrors({ ...blank, drinks: "80" });
    expect(errors.drinks).toBe("Enter a whole number from 0 to 50.");
    expect(hasCheckInErrors(errors)).toBe(true);
  });

  it("says when the ounces are out of range, under the weight", () => {
    expect(checkInErrors({ ...blank, pounds: "172", ounces: "16" }).weight).toBe("Ounces go from 0 to 15.");
  });

  it("does not flag a blank drinks field, which means none", () => {
    expect(checkInErrors({ ...blank, drinks: "   " }).drinks).toBeUndefined();
  });

  it("checks the notes with the diary's own rules", () => {
    const errors = checkInErrors({ ...blank, notes: { ...blank.notes, feeling: 12 as never } });
    expect(errors.notes.feeling).toBeDefined();
  });
});

describe("changesFor", () => {
  it("clears every part of a blank day", () => {
    expect(changesFor(blank)).toEqual({ notes: null, drinks: null, kg: null });
  });

  it("writes what is entered: the notes, the drinks as a count, and the weight in kilograms", () => {
    const changes = changesFor({
      notes: { feeling: 5, comment: " Steady. ", attachments: [] },
      drinks: "3",
      pounds: "150",
      ounces: "8",
    });
    expect(changes.notes).toEqual({ feeling: 5, comment: "Steady." });
    expect(changes.drinks).toBe(3);
    // 150 lb 8 oz is 150.5 lb, which is 68.266 kg.
    expect(changes.kg).toBeCloseTo(68.266, 3);
  });

  it("leaves the weight unset when the pounds are blank, even with ounces typed", () => {
    expect(changesFor({ ...blank, ounces: "4" }).kg).toBeNull();
  });
});
