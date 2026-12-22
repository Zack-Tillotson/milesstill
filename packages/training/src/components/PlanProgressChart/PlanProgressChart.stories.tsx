import { PlanProgressChart } from "./PlanProgressChart";
import { progressSeries } from "../../model/planProgress";

// Local story types: the training package has no Storybook dependency. Dates are fixed so the story is the same each day.
export default {
  title: "Training/Components/PlanProgressChart",
  component: PlanProgressChart,
};

const RANGE = { from: "2027-01-04", to: "2027-03-28" };
const planned = Array.from({ length: 12 }, (_, week) => ({
  date: weekDate(week),
  type: "long" as const,
  distanceMetres: 10_000 + week * 2_000,
}));
const logged = planned.slice(0, 6).map((w) => ({ date: w.date, distanceMetres: w.distanceMetres - 1_000, feeling: 6 }));

function weekDate(week: number): string {
  const start = new Date(Date.UTC(2027, 0, 4 + week * 7));
  return start.toISOString().slice(0, 10);
}

const series = progressSeries(RANGE, planned, logged, "2027-02-14");

export const PlannedAndCompleted = {
  args: { unit: "mi", series, showActual: true, label: "Planned and completed distance over the plan" },
};

export const PlannedOnly = {
  args: { unit: "mi", series, showActual: false, label: "Planned distance over the plan" },
};

export const NothingCompletedYet = {
  args: { unit: "mi", series: progressSeries(RANGE, planned, [], "2027-01-06"), showActual: true, label: "Planned and completed distance over the plan" },
};

// The same plan in kilometres: the axis, its label and the caption follow the unit.
export const InKilometres = {
  args: { unit: "km", series, showActual: true, label: "Planned and completed distance over the plan" },
};
