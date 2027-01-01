import { describe, expect, it } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { MilesStillProvider } from "@milesstill/core";
import { feelingsText, PlanWeekStrip, weekSummaryText } from "./PlanWeekStrip";
import { planWeekRows } from "../../model/planProgress";
import type { PlanWorkoutLike, ProgressLog } from "../../model/planProgress";

// Three weeks, Monday 4 January 2027 to Sunday 24 January 2027. Today is in the first week.
const RANGE = { from: "2027-01-04", to: "2027-01-24" } as const;
const TODAY = "2027-01-06";
const workouts: PlanWorkoutLike[] = [
  { date: "2027-01-04", type: "easy", distanceMetres: 10_000 },
  { date: "2027-01-06", type: "easy", distanceMetres: 10_000 },
  { date: "2027-01-11", type: "long", distanceMetres: 20_000 },
];
const logs: ProgressLog[] = [{ date: "2027-01-04", distanceMetres: 10_200, feeling: 6 }];
const rows = planWeekRows(RANGE, workouts, logs, TODAY, { includeFuture: true });

const render = (props: Partial<React.ComponentProps<typeof PlanWeekStrip>> = {}) =>
  renderToStaticMarkup(
    createElement(MilesStillProvider, null, createElement(PlanWeekStrip, { rows, showActual: true, unit: "km", ...props })),
  );

describe("weekSummaryText", () => {
  const week = { planned: 2, completed: 1, plannedMetres: 20_000, actualMetres: 10_200 };
  it("says how many runs were done, and the distance against the plan", () => {
    expect(weekSummaryText(week, true, "km")).toBe("1 of 2 runs done, 10.2 km of 20.0 km");
  });
  it("says what is planned before the week has run", () => {
    expect(weekSummaryText(week, false, "km")).toBe("2 runs planned, 20.0 km");
  });
  it("says so for a week with nothing planned", () => {
    expect(weekSummaryText({ planned: 0, completed: 0, plannedMetres: 0, actualMetres: 0 }, true, "km")).toBe("Nothing planned");
  });
  it("uses the singular for one run", () => {
    expect(weekSummaryText({ planned: 1, completed: 0, plannedMetres: 10_000, actualMetres: 0 }, false, "km")).toBe("1 run planned, 10.0 km");
  });
});

describe("feelingsText", () => {
  it("gives the average, or why there is none", () => {
    expect(feelingsText({ feelingCount: 0, averageFeeling: null })).toBe("No feelings logged");
    expect(feelingsText({ feelingCount: 2, averageFeeling: 6.5 })).toBe("Average feeling 6.5 of 10");
  });
});

describe("PlanWeekStrip", () => {
  it("lists the weeks first to last, numbered from the start of the plan", () => {
    const html = render({ onSelect: () => undefined });
    expect(html.indexOf("Week 1")).toBeLessThan(html.indexOf("Week 2"));
    expect(html.indexOf("Week 2")).toBeLessThan(html.indexOf("Week 3"));
  });

  it("presses the chip of the week being shown, and no other", () => {
    const html = render({ onSelect: () => undefined, selectedWeekStart: "2027-01-04" });
    expect(html.match(/aria-pressed="true"/g)).toHaveLength(1);
    expect(html.match(/aria-pressed="false"/g)).toHaveLength(2);
  });

  it("labels the current week, and its count of runs done", () => {
    const html = render({ onSelect: () => undefined });
    expect(html).toContain("This week");
    expect(html).toContain("1 of 2 runs done");
  });

  it("is read only with no onSelect: a group of labelled weeks, not buttons", () => {
    const html = render();
    expect(html).not.toContain("<button");
    expect(html).toContain('role="group"');
  });

  it("says there are no weeks when the plan has none", () => {
    expect(render({ rows: [] })).toContain("No weeks to show yet.");
  });
});
