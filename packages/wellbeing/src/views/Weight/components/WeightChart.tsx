"use client";

import { Box } from "@mantine/core";
import type { DistanceUnit } from "@milesstill/core/units";
import type { DateKey } from "@milesstill/shared";
import { shortDate } from "../../../model/injury";
import { daysBetween, formatWeight, shownWeight, weightUnitOf, type WeighIn } from "../../../model/weight";

type Props = {
  /** The weigh-ins in the window, oldest first. At least one. */
  weighIns: WeighIn[];
  /** The first and last day of the window, so the line is placed by date and a gap stays a gap. */
  from: DateKey;
  to: DateKey;
  unit: DistanceUnit;
};

const WIDTH = 640;
const HEIGHT = 220;
const LEFT = 48;
const RIGHT = 12;
const TOP = 12;
const BOTTOM = 26;

// Weight over the window, as dots joined by a line, placed by date. A day with no weigh-in is a gap, and the line runs across
// it: weight is never drawn as 0. Hand-built SVG, no chart library. The chart is also described in its label, so the figures are
// never only in the picture.
export function WeightChart({ weighIns, from, to, unit }: Props) {
  const values = weighIns.map((weighIn) => shownWeight(weighIn.kg, unit));
  const low = Math.min(...values);
  const high = Math.max(...values);
  const pad = Math.max(0.5, (high - low) * 0.15);
  const bottom = Math.floor(low - pad);
  const top = Math.ceil(high + pad);
  const span = Math.max(1, daysBetween(from, to));
  const x = (date: DateKey) => LEFT + (daysBetween(from, date) / span) * (WIDTH - LEFT - RIGHT);
  const y = (value: number) => TOP + (1 - (value - bottom) / (top - bottom)) * (HEIGHT - TOP - BOTTOM);
  const points = weighIns.map((weighIn, index) => ({ cx: x(weighIn.date), cy: y(values[index]) }));
  const middle = (top + bottom) / 2;
  const label = weighIns.length === 1 ? "one weigh-in" : `${weighIns.length} weigh-ins`;
  const first = weighIns[0];
  const last = weighIns[weighIns.length - 1];

  return (
    <Box
      component="svg"
      viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
      role="img"
      aria-label={`Line chart of weight, ${label} from ${shortDate(from)} to ${shortDate(to)}, between ${low.toFixed(1)} and ${high.toFixed(1)} ${weightUnitOf(unit)}. First ${formatWeight(first.kg, unit)} on ${shortDate(first.date)}, latest ${formatWeight(last.kg, unit)} on ${shortDate(last.date)}.`}
      style={{ width: "100%", height: "auto", display: "block" }}
    >
      {[top, middle, bottom].map((tick) => (
        <g key={tick}>
          <line x1={LEFT} x2={WIDTH - RIGHT} y1={y(tick)} y2={y(tick)} stroke="var(--mantine-color-default-border)" strokeWidth={1} />
          <text x={LEFT - 6} y={y(tick)} textAnchor="end" dominantBaseline="middle" fontSize={12} fill="var(--mantine-color-dimmed)">
            {Number.isInteger(tick) ? tick : tick.toFixed(1)}
          </text>
        </g>
      ))}
      <text x={LEFT} y={HEIGHT - 6} textAnchor="start" fontSize={12} fill="var(--mantine-color-dimmed)">
        {shortDate(from)}
      </text>
      <text x={WIDTH - RIGHT} y={HEIGHT - 6} textAnchor="end" fontSize={12} fill="var(--mantine-color-dimmed)">
        {shortDate(to)}
      </text>
      {points.length > 1 ? (
        <polyline points={points.map((point) => `${point.cx},${point.cy}`).join(" ")} fill="none" stroke="var(--mantine-color-interactive-filled)" strokeWidth={2} strokeLinejoin="round" />
      ) : null}
      {points.map((point, index) => (
        <circle key={weighIns[index].date} cx={point.cx} cy={point.cy} r={3.5} fill="var(--mantine-color-interactive-filled)" />
      ))}
    </Box>
  );
}
