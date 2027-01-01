// The check-in's draft for one day: the diary's fields, the drinks and the weight, as the form holds them. Pure, so the one Save
// and its rules can be tested without the page. A blank drinks or weight field means nothing was logged for the day.
import {
  notesFormOf,
  notesFromForm,
  validateNotes,
  type DayNotes,
  type NotesErrors,
  type NotesForm,
} from "@milesstill/training";
import { countFromInput, drinkError, kgFromPoundsOunces, poundsAndOunces, weightError } from "@milesstill/wellbeing";

export type CheckInDraft = {
  notes: NotesForm;
  /** The drinks as typed: blank means none logged. */
  drinks: string;
  /** The weigh-in as typed, in pounds and ounces. Blank pounds means no weigh-in. */
  pounds: string;
  ounces: string;
};

export type CheckInErrors = { notes: NotesErrors; drinks?: string; weight?: string };

/** What was stored for the day, as the form starts from it. */
export type StoredDay = { notes?: DayNotes; drinks?: number; kg?: number };

export function draftFrom(stored: StoredDay): CheckInDraft {
  if (stored.kg === undefined) {
    return { notes: notesFormOf(stored.notes), drinks: stored.drinks === undefined ? "" : String(stored.drinks), pounds: "", ounces: "" };
  }
  const { pounds, ounces } = poundsAndOunces(stored.kg);
  return {
    notes: notesFormOf(stored.notes),
    drinks: stored.drinks === undefined ? "" : String(stored.drinks),
    pounds: String(pounds),
    ounces: String(ounces),
  };
}

/** The messages for the draft, each under the field it is about. Empty fields are not errors. */
export function checkInErrors(draft: CheckInDraft): CheckInErrors {
  const drinks = draft.drinks.trim() === "" ? null : drinkError(draft.drinks);
  const weight = weightError(draft.pounds, draft.ounces);
  return {
    notes: validateNotes(draft.notes),
    ...(drinks ? { drinks } : {}),
    ...(weight ? { weight } : {}),
  };
}

export function hasCheckInErrors(errors: CheckInErrors): boolean {
  return Object.values(errors.notes).some(Boolean) || Boolean(errors.drinks) || Boolean(errors.weight);
}

/** What to write for the day: the notes (null clears them), the drinks and the weight (null clears each). */
export function changesFor(draft: CheckInDraft): { notes: DayNotes | null; drinks: number | null; kg: number | null } {
  return {
    notes: notesFromForm(draft.notes),
    drinks: draft.drinks.trim() === "" ? null : countFromInput(draft.drinks),
    kg: kgFromPoundsOunces(draft.pounds, draft.ounces),
  };
}
