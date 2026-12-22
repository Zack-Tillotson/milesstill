// Axis scale for the progress graph. Pure.
import { metresToUnit, type DistanceUnit } from "@milesstill/core/units";

export type NiceScale = {
  /** The top of the axis, in the unit asked for. A whole multiple of `step`. */
  max: number;
  step: number;
  /** The values to label, in the unit, from 0 up to `max`. */
  ticks: number[];
};

const STEPS = [1, 2, 5, 10, 20, 25, 50, 100, 200, 250, 500, 1000, 2000, 5000];

/**
 * A scale for a distance axis that starts at zero, in kilometres or miles. It picks a round step so the axis has at most five labelled
 * intervals, and rounds the top up to a whole step so the highest value is never on the edge of the graph.
 */
export function niceScale(maxMetres: number, unit: DistanceUnit): NiceScale {
  const max = metresToUnit(Math.max(0, maxMetres), unit);
  if (max === 0) return { max: 4, step: 1, ticks: [0, 1, 2, 3, 4] };
  // The smallest round step that keeps the axis to five labelled intervals or fewer.
  const step = STEPS.find((candidate) => Math.ceil(max / candidate) <= 5) ?? Math.ceil(max / 5 / 1000) * 1000;
  const top = Math.max(step, Math.ceil(max / step) * step);
  const ticks: number[] = [];
  for (let value = 0; value <= top + 1e-9; value += step) ticks.push(value);
  return { max: top, step, ticks };
}

/** The labelled weeks on the x axis: every week for a short plan, thinning out for a long one so labels never crowd. */
export function weekTicks(weeks: number, maxLabels = 8): number[] {
  if (weeks <= 0) return [];
  const every = Math.max(1, Math.ceil(weeks / maxLabels));
  const ticks: number[] = [];
  for (let week = 1; week <= weeks; week += every) ticks.push(week);
  return ticks;
}
