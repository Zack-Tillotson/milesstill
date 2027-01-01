"use client";

import { Stack } from "@mantine/core";
import type { DistanceUnit } from "@milesstill/core";
import type { DateKey } from "@milesstill/shared";
import { LONG_PLAN_POSITIONS, longPlanSeed } from "../../memory/longPlan";
import { feelingByDate } from "../../model/notes";
import { planWeekRows, progressSeries } from "../../model/planProgress";
import { PlanProgressChart } from "../PlanProgressChart/PlanProgressChart";
import { PlanWeekStrip } from "../PlanWeekStrip/PlanWeekStrip";

/** The day the sample is "taken" on, fixed so the preview reads the same on every visit and in every build. */
const SAMPLE_TODAY: DateKey = "2027-03-10";
const SAMPLE_NAME = "Marathon build, 26 weeks";

function buildSample() {
  const seed = longPlanSeed(LONG_PLAN_POSITIONS.middle, SAMPLE_TODAY, 0);
  const plan = seed.plan!;
  const workouts = seed.workouts ?? [];
  const logs = seed.logs ?? [];
  const range = { from: plan.startDate, to: plan.endDate };
  return {
    series: progressSeries(range, workouts, logs, SAMPLE_TODAY),
    rows: planWeekRows(range, workouts, logs, SAMPLE_TODAY, { feelingByDate: feelingByDate(new Map(), logs), includeFuture: true }),
  };
}

let cached: ReturnType<typeof buildSample> | undefined;
const sample = () => (cached ??= buildSample());

// A fixed sample of the athlete's Training page: the plan's progress graph and its week strip, read only. It is for pages that
// show what the product looks like, such as the front page. Nothing is read from the database, and the data is invented, so
// say so next to it. The data is in meters, so it reads in whichever unit the page asks for.
export function PlanProgressPreview({ unit }: { unit: DistanceUnit }) {
  const { series, rows } = sample();

  return (
    <Stack gap="lg">
      <PlanProgressChart series={series} showActual unit={unit} label={`Sample plan, ${SAMPLE_NAME}: planned and completed distance by week`} />
      <PlanWeekStrip rows={rows} showActual unit={unit} />
    </Stack>
  );
}
