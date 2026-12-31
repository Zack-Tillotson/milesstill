import { describe, expect, it } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { MilesStillProvider } from "@milesstill/core";
import { PlanWeekCalendar, feelingsText } from "./PlanWeekCalendar";
import { planWeekRows } from "../../model/planProgress";

const RANGE = { from: "2027-01-04", to: "2027-01-24" };
const workouts = [
  { date: "2027-01-04", type: "easy" as const, distanceMetres: 8000 },
  { date: "2027-01-06", type: "long" as const, distanceMetres: 12000 },
  { date: "2027-01-11", type: "easy" as const, distanceMetres: 8000 },
];
const logs = [{ date: "2027-01-04", distanceMetres: 8000, feeling: 6 }, { date: "2027-01-11", distanceMetres: 7000, feeling: 8 }];

const html = (showActual: boolean, rows = planWeekRows(RANGE, workouts, logs, "2027-01-12"), unit: "km" | "mi" = "km") =>
  renderToStaticMarkup(createElement(MilesStillProvider, { children: createElement(PlanWeekCalendar, { rows, showActual, unit, renderWeek: () => null }) }));

describe("PlanWeekCalendar", () => {
  it("lists the latest week first, with workouts completed of planned and the feelings", () => {
    const out = html(true);
    expect(out.indexOf("11 Jan to 17 Jan")).toBeLessThan(out.indexOf("4 Jan to 10 Jan"));
    expect(out).toContain("1 of 1 workout completed");
    expect(out).toContain("1 of 2 workouts completed");
    expect(out).toContain("Average feeling 8 of 10");
  });

  it("marks the current week", () => {
    expect(html(true)).toContain("This week");
  });

  it("shows only what is planned when completed workouts are not shown", () => {
    const out = html(false);
    expect(out).toContain("2 workouts planned, 20.0 km");
    expect(out).not.toContain("completed");
    expect(out).not.toContain("feeling");
  });

  it("shows the planned distance in miles when asked", () => {
    expect(html(false, undefined, "mi")).toContain("2 workouts planned, 12.4 mi");
  });

  it("starts with every week closed, each a button that says whether it is open", () => {
    expect(html(true)).toContain('aria-expanded="false"');
  });

  it("says when there are no weeks yet", () => {
    expect(html(true, [])).toContain("No weeks to show yet.");
  });
});

describe("feelingsText", () => {
  it("says why there is no average", () => {
    expect(feelingsText({ feelingCount: 0, averageFeeling: null })).toBe("No feelings logged");
  });
});
