// What a user chooses for themselves, stored at users/{uid}/preferences (D-120). Today that is the unit for distances.
import { DEFAULT_UNIT, isDistanceUnit, type DistanceUnit } from "@milesstill/core/units";

export type UserPreferences = {
  /** Distances and paces everywhere in the app are shown in this unit. They are stored in meters. */
  units: DistanceUnit;
};

export const DEFAULT_PREFERENCES: UserPreferences = { units: DEFAULT_UNIT };

/** The stored value as preferences, or null when nothing usable is stored. A bad value never breaks a page. */
export function parsePreferences(value: unknown): UserPreferences | null {
  if (typeof value !== "object" || value === null) return null;
  const { units } = value as Record<string, unknown>;
  return isDistanceUnit(units) ? { units } : null;
}
