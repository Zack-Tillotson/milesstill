"use client";

import { Text } from "@mantine/core";
import type { ProgressPoint, ProgressSeries } from "../../model/planProgress";
import { niceScale, weekTicks } from "../../model/chartScale";
import { formatDistance, metresToUnit, unitLabel, type DistanceUnit } from "@milesstill/core";

const WIDTH = 640;
const HEIGHT = 260;
const LEFT = 52;
const RIGHT = 16;
const TOP = 16;
const BOTTOM = 40;

type Props = {
  series: ProgressSeries;
  /** Show the completed distance, as a filled line. A coach's view of a plan shows the planned line only. */
  showActual: boolean;
  /** What the graph is, for screen readers, for example "Planned and completed distance over the plan". */
  label: string;
  /** The unit up the y axis and in the caption. The series itself is in metres. */
  unit: DistanceUnit;
};

// The plan's distance over its length (weeks on the x axis, kilometres or miles up the y axis). The planned line runs across the
// whole plan. The completed distance is a filled area in another colour, and it stops at today.
export function PlanProgressChart({ series, showActual, label, unit }: Props) {
  const actual = showActual ? series.actual : null;
  const topMetres = Math.max(series.plannedMetres, actual ? series.actualMetres : 0, 1000);
  const scale = niceScale(topMetres, unit);
  const innerW = WIDTH - LEFT - RIGHT;
  const innerH = HEIGHT - TOP - BOTTOM;
  const x = (day: number) => LEFT + (Math.min(day, series.totalDays) / series.totalDays) * innerW;
  const y = (value: number) => TOP + innerH - (Math.min(value, scale.max) / scale.max) * innerH;

  const linePath = (points: readonly ProgressPoint[]) =>
    points.map((p, i) => `${i === 0 ? "M" : "L"}${x(p.day).toFixed(1)} ${y(metresToUnit(p.metres, unit)).toFixed(1)}`).join(" ");

  const plannedPath = linePath(series.planned);
  let actualArea: string | null = null;
  let actualLine: string | null = null;
  if (actual && actual.length > 0) {
    const last = actual[actual.length - 1];
    actualLine = linePath(actual);
    actualArea = `${actualLine} L${x(last.day).toFixed(1)} ${y(0).toFixed(1)} L${x(0).toFixed(1)} ${y(0).toFixed(1)} Z`;
  }

  const weeks = weekTicks(series.totalWeeks);
  const caption = showActual
    ? `Planned ${formatDistance(series.plannedMetres, unit)} over ${series.totalWeeks} ${series.totalWeeks === 1 ? "week" : "weeks"}. Completed ${formatDistance(series.actualMetres, unit)} so far.`
    : `Planned ${formatDistance(series.plannedMetres, unit)} over ${series.totalWeeks} ${series.totalWeeks === 1 ? "week" : "weeks"}.`;

  return (
    <figure style={{ margin: 0 }}>
      <svg
        viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
        width="100%"
        role="img"
        aria-label={`${label}. ${caption}`}
        style={{ display: "block", overflow: "visible" }}
      >
        {scale.ticks.map((tick) => (
          <g key={tick}>
            <line x1={LEFT} x2={WIDTH - RIGHT} y1={y(tick)} y2={y(tick)} stroke="var(--mantine-color-default-border)" strokeWidth={1} />
            <text x={LEFT - 8} y={y(tick)} textAnchor="end" dominantBaseline="middle" fontSize={12} fill="var(--mantine-color-dimmed)">
              {tick}
            </text>
          </g>
        ))}
        {weeks.map((week) => (
          <text key={week} x={x(week * 7)} y={HEIGHT - BOTTOM + 18} textAnchor="middle" fontSize={12} fill="var(--mantine-color-dimmed)">
            {week}
          </text>
        ))}
        <text x={LEFT + innerW / 2} y={HEIGHT - 4} textAnchor="middle" fontSize={12} fill="var(--mantine-color-dimmed)">
          Weeks into the plan
        </text>
        <text x={12} y={TOP + innerH / 2} textAnchor="middle" fontSize={12} fill="var(--mantine-color-dimmed)" transform={`rotate(-90 12 ${TOP + innerH / 2})`}>
          {unitLabel(unit)}
        </text>

        {actualArea ? <path d={actualArea} fill="var(--milesstill-lilac)" fillOpacity={0.55} /> : null}
        <path d={plannedPath} fill="none" stroke="var(--mantine-color-text)" strokeWidth={2} strokeLinejoin="round" />
        {actualLine ? <path d={actualLine} fill="none" stroke="var(--milesstill-violet)" strokeWidth={2.5} strokeLinejoin="round" /> : null}
      </svg>
      <Text component="figcaption" size="sm" c="dimmed" mt="xs">
        {caption}
      </Text>
    </figure>
  );
}
