// Axis scale for the progress graph. Pure.

export type NiceScale = {
  /** The top of the axis, in kilometres. A whole multiple of `stepKm`. */
  maxKm: number;
  stepKm: number;
  /** The kilometre values to label, from 0 up to `maxKm`. */
  ticks: number[];
};

const STEPS = [1, 2, 5, 10, 20, 25, 50, 100, 200, 250, 500, 1000, 2000, 5000];

/**
 * A scale for a distance axis that starts at zero. It picks a round step so the axis has at most five labelled
 * intervals, and rounds the top up to a whole step so the highest value is never on the edge of the graph.
 */
export function niceScale(maxMetres: number): NiceScale {
  const maxKm = Math.max(0, maxMetres) / 1000;
  if (maxKm === 0) return { maxKm: 4, stepKm: 1, ticks: [0, 1, 2, 3, 4] };
  // The smallest round step that keeps the axis to five labelled intervals or fewer.
  const stepKm = STEPS.find((step) => Math.ceil(maxKm / step) <= 5) ?? Math.ceil(maxKm / 5 / 1000) * 1000;
  const top = Math.max(stepKm, Math.ceil(maxKm / stepKm) * stepKm);
  const ticks: number[] = [];
  for (let value = 0; value <= top + 1e-9; value += stepKm) ticks.push(value);
  return { maxKm: top, stepKm, ticks };
}

/** The labelled weeks on the x axis: every week for a short plan, thinning out for a long one so labels never crowd. */
export function weekTicks(weeks: number, maxLabels = 8): number[] {
  if (weeks <= 0) return [];
  const every = Math.max(1, Math.ceil(weeks / maxLabels));
  const ticks: number[] = [];
  for (let week = 1; week <= weeks; week += every) ticks.push(week);
  return ticks;
}
