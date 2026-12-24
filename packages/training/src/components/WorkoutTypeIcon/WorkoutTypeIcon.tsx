import { icons, type IconName } from "@milesstill/core";
import type { WorkoutType } from "../../model/records";

/** The icon for each kind of workout. Each type has its own, so a plan can be read at a glance. */
export const WORKOUT_TYPE_ICONS: Record<WorkoutType, IconName> = {
  easy: "run",
  long: "longRun",
  tempo: "zone",
  intervals: "intervalsRun",
  recovery: "recoveryRun",
  race: "race",
  rest: "restDay",
  cross: "crossTraining",
  strength: "strength",
};

type Props = {
  type: WorkoutType;
  /** Icon size in px. The sizes in the brand set are 16, 20, 24 and 32. */
  size?: number;
};

// The icon is decorative: the type's name is always written next to it, so the icon is hidden from screen readers.
export function WorkoutTypeIcon({ type, size = 20 }: Props) {
  const Icon = icons[WORKOUT_TYPE_ICONS[type]];
  return <Icon size={size} aria-hidden="true" />;
}
