import { describe, expect, it } from "vitest";
import {
  addQualification,
  BIO_MAX,
  draftFromProfile,
  emptyProfileDraft,
  hasProfileErrors,
  isValidPhotoUrl,
  nextOfferingId,
  newOffering,
  profileFromDraft,
  removeQualification,
  validateProfileDraft,
  MAX_QUALIFICATIONS,
} from "./profile";

describe("isValidPhotoUrl", () => {
  it("allows blank and https", () => {
    expect(isValidPhotoUrl("")).toBe(true);
    expect(isValidPhotoUrl("https://example.test/me.jpg")).toBe(true);
  });
  it("refuses http, other text, and javascript links", () => {
    expect(isValidPhotoUrl("http://example.test/me.jpg")).toBe(false);
    expect(isValidPhotoUrl("not a url")).toBe(false);
    expect(isValidPhotoUrl("javascript:alert(1)")).toBe(false);
  });
});

describe("qualifications", () => {
  it("adds trimmed text and ignores blanks and case-insensitive duplicates", () => {
    let list = addQualification([], "  RRCA Coach  ");
    list = addQualification(list, "rrca coach");
    list = addQualification(list, "   ");
    expect(list).toEqual(["RRCA Coach"]);
  });
  it("stops at the maximum", () => {
    const full = Array.from({ length: MAX_QUALIFICATIONS }, (_, i) => `Q${i}`);
    expect(addQualification(full, "One more")).toHaveLength(MAX_QUALIFICATIONS);
  });
  it("removes by index", () => {
    expect(removeQualification(["a", "b", "c"], 1)).toEqual(["a", "c"]);
  });
});

describe("offerings", () => {
  it("gives a new offering an id not already used", () => {
    const first = newOffering(nextOfferingId([]));
    const second = nextOfferingId([first]);
    expect(first).toEqual({ id: "offering-1", name: "", description: "", priceText: "" });
    expect(second).toBe("offering-2");
    expect(nextOfferingId([{ ...first, id: "offering-2" }])).toBe("offering-3");
  });
});

describe("validateProfileDraft", () => {
  it("requires a display name", () => {
    expect(validateProfileDraft(emptyProfileDraft("  "))).toHaveProperty("displayName");
    expect(hasProfileErrors(validateProfileDraft(emptyProfileDraft("Sam Rivera")))).toBe(false);
  });
  it("limits the bio", () => {
    const draft = { ...emptyProfileDraft("Sam"), bio: "x".repeat(BIO_MAX + 1) };
    expect(validateProfileDraft(draft)).toHaveProperty("bio");
  });
  it("requires every offering to have a name", () => {
    const draft = { ...emptyProfileDraft("Sam"), offerings: [newOffering("offering-1")] };
    expect(validateProfileDraft(draft)).toHaveProperty("offerings");
  });
});

describe("profileFromDraft and draftFromProfile", () => {
  it("trims text, drops a blank photo, and sets the coach and time", () => {
    const profile = profileFromDraft(
      "sam",
      {
        displayName: "  Sam Rivera ",
        bio: " Coaches marathons. ",
        photoURL: "  ",
        qualifications: [" RRCA ", ""],
        offerings: [{ id: "offering-1", name: " Plan ", description: "", priceText: " £80 a month " }],
      },
      42,
    );
    expect(profile).toEqual({
      coachId: "sam",
      displayName: "Sam Rivera",
      bio: "Coaches marathons.",
      qualifications: ["RRCA"],
      offerings: [{ id: "offering-1", name: "Plan", description: "", priceText: "£80 a month" }],
      updatedAt: 42,
    });
  });
  it("round-trips a stored profile into a draft", () => {
    const draft = draftFromProfile({
      coachId: "sam",
      displayName: "Sam",
      bio: "Bio",
      photoURL: "https://example.test/p.jpg",
      qualifications: ["RRCA"],
      offerings: [],
      updatedAt: 1,
    });
    expect(draft).toEqual({
      displayName: "Sam",
      bio: "Bio",
      photoURL: "https://example.test/p.jpg",
      qualifications: ["RRCA"],
      offerings: [],
    });
  });
});
