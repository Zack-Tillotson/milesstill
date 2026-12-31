// The owner's race form: its draft, its validation, and the save input it becomes (PRD FR-011). Pure.
import type { DistanceUnit } from "@milesstill/core";
import { isDateKey, type DateKey } from "@milesstill/shared";
import type { RaceDayCallables } from "../contracts";
import { MAX_GOAL_DISTANCE_METRES, MAX_GOAL_PACE_SECONDS_PER_KM } from "./goals";
import type { Race } from "./records";

export const MAX_RACE_NAME_LENGTH = 120;
export const MAX_RACE_NOTES_LENGTH = 2000;

export type RaceDraft = {
  name: string;
  date: string;
  notes: string;
  /** The unit for this race. Null: each viewer sees their own setting. */
  units: DistanceUnit | null;
  /** In meters. Null when not set. */
  goalDistanceMetres: number | null;
  /** In seconds per kilometer. Null when not set. */
  goalPaceSecondsPerKm: number | null;
  shareNotes: boolean;
  shareCheckIns: boolean;
  commentsEnabled: boolean;
  active: boolean;
};

export type RaceErrors = Partial<Record<"name" | "date" | "notes" | "goalDistance" | "goalPace", string>>;

/** The save input the race form builds. */
export type RaceSaveFields = RaceDayCallables["saveRaceEvent"]["input"];
export type RaceCheck = { ok: true; value: RaceSaveFields } | { ok: false; errors: RaceErrors };

/**
 * A new race starts with nothing shared with followers, so the owner opts in to each thing.
 * Comments and the link start on, as the owner will usually want them while the race is near.
 */
export function newRaceDraft(): RaceDraft {
  return { name: "", date: "", notes: "", units: null, goalDistanceMetres: null, goalPaceSecondsPerKm: null, shareNotes: false, shareCheckIns: false, commentsEnabled: true, active: true };
}

export function draftFromRace(race: Race): RaceDraft {
  return {
    name: race.name,
    date: race.date,
    notes: race.notes ?? "",
    units: race.units ?? null,
    goalDistanceMetres: race.goalDistanceMetres ?? null,
    goalPaceSecondsPerKm: race.goalPaceSecondsPerKm ?? null,
    shareNotes: race.shareFields.notes,
    shareCheckIns: race.shareFields.checkIns,
    commentsEnabled: race.commentsEnabled,
    active: race.active,
  };
}

export function validateRaceDraft(draft: RaceDraft): RaceCheck {
  const errors: RaceErrors = {};
  const name = draft.name.trim();
  const notes = draft.notes.trim();
  const date: DateKey = draft.date.trim();
  if (name.length === 0) errors.name = "Enter the race name.";
  else if (name.length > MAX_RACE_NAME_LENGTH) errors.name = `Use ${MAX_RACE_NAME_LENGTH} characters or fewer.`;
  if (!isDateKey(date)) errors.date = "Enter the race date.";
  if (notes.length > MAX_RACE_NOTES_LENGTH) errors.notes = `Use ${MAX_RACE_NOTES_LENGTH} characters or fewer.`;
  if (draft.goalDistanceMetres !== null && !(draft.goalDistanceMetres > 0 && draft.goalDistanceMetres <= MAX_GOAL_DISTANCE_METRES)) {
    errors.goalDistance = "Enter a distance above zero, or leave it empty.";
  }
  if (draft.goalPaceSecondsPerKm !== null && !(draft.goalPaceSecondsPerKm > 0 && draft.goalPaceSecondsPerKm <= MAX_GOAL_PACE_SECONDS_PER_KM)) {
    errors.goalPace = "Enter a pace above zero, or leave it empty.";
  }
  if (Object.keys(errors).length > 0) return { ok: false, errors };
  return {
    ok: true,
    value: {
      name,
      date,
      notes,
      units: draft.units,
      goalDistanceMetres: draft.goalDistanceMetres,
      goalPaceSecondsPerKm: draft.goalPaceSecondsPerKm,
      shareFields: { notes: draft.shareNotes, checkIns: draft.shareCheckIns },
      commentsEnabled: draft.commentsEnabled,
      active: draft.active,
    },
  };
}
