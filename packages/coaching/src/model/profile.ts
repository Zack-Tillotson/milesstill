// Pure helpers for the coach profile editor (FR-003). No I/O.
import type { CoachProfile, Offering } from "./records";

export const DISPLAY_NAME_MAX = 100;
export const BIO_MAX = 2000;
export const PHOTO_URL_MAX = 2048;
export const QUALIFICATION_MAX = 200;
export const OFFERING_NAME_MAX = 100;
export const OFFERING_DESCRIPTION_MAX = 500;
export const PRICE_TEXT_MAX = 100;
export const MAX_QUALIFICATIONS = 20;
export const MAX_OFFERINGS = 20;

/** What the editor holds before saving. The id and update time come from the save. */
export type ProfileDraft = Omit<CoachProfile, "coachId" | "updatedAt">;

export type ProfileErrors = {
  displayName?: string;
  bio?: string;
  photoURL?: string;
  qualifications?: string;
  offerings?: string;
};

export function emptyProfileDraft(displayName = ""): ProfileDraft {
  return { displayName, bio: "", qualifications: [], offerings: [] };
}

export function draftFromProfile(profile: CoachProfile): ProfileDraft {
  return {
    displayName: profile.displayName,
    bio: profile.bio,
    ...(profile.photoURL ? { photoURL: profile.photoURL } : {}),
    qualifications: [...profile.qualifications],
    offerings: profile.offerings.map((o) => ({ ...o })),
  };
}

/** A photo URL must be https. Blank is allowed (no photo). */
export function isValidPhotoUrl(value: string): boolean {
  const text = value.trim();
  if (text === "") return true;
  if (text.length > PHOTO_URL_MAX) return false;
  try {
    return new URL(text).protocol === "https:";
  } catch {
    return false;
  }
}

/** Add a qualification: trimmed, blank and case-insensitive duplicates ignored, capped. */
export function addQualification(list: readonly string[], raw: string): string[] {
  const text = raw.trim().replace(/\s+/g, " ").slice(0, QUALIFICATION_MAX);
  if (text === "" || list.length >= MAX_QUALIFICATIONS) return [...list];
  if (list.some((q) => q.toLowerCase() === text.toLowerCase())) return [...list];
  return [...list, text];
}

export function removeQualification(list: readonly string[], index: number): string[] {
  return list.filter((_, i) => i !== index);
}

/** A new, blank offering with the given id. */
export function newOffering(id: string): Offering {
  return { id, name: "", description: "", priceText: "" };
}

/** An id for a new offering that is not already used. */
export function nextOfferingId(offerings: readonly Offering[]): string {
  const used = new Set(offerings.map((o) => o.id));
  let n = offerings.length + 1;
  while (used.has(`offering-${n}`)) n += 1;
  return `offering-${n}`;
}

export function validateProfileDraft(draft: ProfileDraft): ProfileErrors {
  const errors: ProfileErrors = {};
  const name = draft.displayName.trim();
  if (name === "") errors.displayName = "Enter the name athletes will see.";
  else if (name.length > DISPLAY_NAME_MAX) errors.displayName = `Use ${DISPLAY_NAME_MAX} characters or fewer.`;
  if (draft.bio.length > BIO_MAX) errors.bio = `Use ${BIO_MAX} characters or fewer.`;
  if (!isValidPhotoUrl(draft.photoURL ?? "")) errors.photoURL = "Enter a web address that starts with https://.";
  if (draft.qualifications.length > MAX_QUALIFICATIONS) errors.qualifications = `At most ${MAX_QUALIFICATIONS} qualifications.`;
  if (draft.offerings.length > MAX_OFFERINGS) errors.offerings = `At most ${MAX_OFFERINGS} offerings.`;
  else if (draft.offerings.some((o) => o.name.trim() === "")) errors.offerings = "Give every offering a name, or remove it.";
  else if (
    draft.offerings.some(
      (o) =>
        o.name.length > OFFERING_NAME_MAX ||
        o.description.length > OFFERING_DESCRIPTION_MAX ||
        o.priceText.length > PRICE_TEXT_MAX,
    )
  )
    errors.offerings = "An offering name, description, or price is too long.";
  return errors;
}

export function hasProfileErrors(errors: ProfileErrors): boolean {
  return Object.keys(errors).length > 0;
}

/** The record to store: trimmed text, no empty photo field, update time set. */
export function profileFromDraft(coachId: string, draft: ProfileDraft, updatedAt: number): CoachProfile {
  const photo = (draft.photoURL ?? "").trim();
  return {
    coachId,
    displayName: draft.displayName.trim(),
    bio: draft.bio.trim(),
    ...(photo ? { photoURL: photo } : {}),
    qualifications: draft.qualifications.map((q) => q.trim()).filter((q) => q !== ""),
    offerings: draft.offerings.map((o) => ({
      id: o.id,
      name: o.name.trim(),
      description: o.description.trim(),
      priceText: o.priceText.trim(),
    })),
    updatedAt,
  };
}
