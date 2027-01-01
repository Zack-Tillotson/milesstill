// A run against the planned workout it was for: did it match the plan, and did the heart-rate zone match? Pure: no clock, no I/O.
// The rule is the owner's: within about 10% is on plan. A run that stops well short is cut short, which is a different
// signal from a run that is consistently a little short (that shows in the week's totals, not on one run).
import type { HeartRateZone } from "./records";

/** How far a run may be from the plan and still count as on plan: 10% either way. */
export const ON_PLAN_TOLERANCE = 0.1;

/** Below this share of the planned figure, the run was cut short: called off part way, or stopped by an injury. */
export const CUT_SHORT_BELOW = 0.6;

export type PlanFigures = { distanceMetres?: number; durationSeconds?: number; zone?: HeartRateZone };
export type ActualFigures = { distanceMetres: number; durationSeconds: number; zone?: HeartRateZone };

export type PlanVerdict = "on-plan" | "longer" | "shorter" | "cut-short";

export type PlanComparison = {
  /** The figure the verdict is judged on: the distance when the plan has one, otherwise the time. */
  basis: "distance" | "time";
  verdict: PlanVerdict;
  /** How far over (+) or under (-) the plan, as a whole percentage. */
  percent: number;
  /** A soft note when the run's zone differs from the planned zone. It never changes the verdict. */
  zone: { planned: HeartRateZone; actual: HeartRateZone } | null;
};

/** Compares a run with its planned workout. Null when the plan has no distance or time to compare against. */
export function comparePlan(planned: PlanFigures, actual: ActualFigures): PlanComparison | null {
  let basis: PlanComparison["basis"];
  let ratio: number;
  if (planned.distanceMetres !== undefined && planned.distanceMetres > 0) {
    basis = "distance";
    ratio = actual.distanceMetres / planned.distanceMetres;
  } else if (planned.durationSeconds !== undefined && planned.durationSeconds > 0) {
    basis = "time";
    ratio = actual.durationSeconds / planned.durationSeconds;
  } else {
    return null;
  }
  // Rounded to a thousandth, so a run exactly 10% over or under is on the boundary rather than a rounding error away from it.
  ratio = Math.round(ratio * 1000) / 1000;

  const verdict: PlanVerdict =
    ratio < CUT_SHORT_BELOW ? "cut-short" : ratio < 1 - ON_PLAN_TOLERANCE ? "shorter" : ratio > 1 + ON_PLAN_TOLERANCE ? "longer" : "on-plan";

  const zone = planned.zone !== undefined && actual.zone !== undefined && planned.zone !== actual.zone ? { planned: planned.zone, actual: actual.zone } : null;

  return { basis, verdict, percent: Math.round((ratio - 1) * 100), zone };
}
