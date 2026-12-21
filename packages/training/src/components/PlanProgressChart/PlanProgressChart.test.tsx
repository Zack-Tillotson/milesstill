import { describe, expect, it } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { MilesStillProvider } from "@milestill/core";
import { PlanProgressChart } from "./PlanProgressChart";
import { progressSeries } from "../../model/planProgress";

const RANGE = { from: "2027-01-04", to: "2027-01-24" };
const series = progressSeries(
  RANGE,
  [{ date: "2027-01-04", type: "easy", distanceMetres: 10_000 }, { date: "2027-01-11", type: "long", distanceMetres: 20_000 }],
  [{ date: "2027-01-04", distanceMetres: 8_000 }],
  "2027-01-06",
);

const render = (showActual: boolean) =>
  renderToStaticMarkup(createElement(MilesStillProvider, { children: createElement(PlanProgressChart, { series, showActual, label: "Distance over the plan" }) }));

describe("PlanProgressChart", () => {
  it("draws the planned line and the completed area when showing actual", () => {
    const html = render(true);
    expect(html).toContain("<svg");
    expect(html).toContain("var(--milestill-lilac)");
    expect(html).toContain("Completed 8.0 km so far");
  });

  it("draws the planned line only for a plan with no completed runs", () => {
    const html = render(false);
    expect(html).not.toContain("var(--milestill-lilac)");
    expect(html).toContain("Planned 30.0 km over 3 weeks.");
  });

  it("is labelled for screen readers with the same figures as the caption", () => {
    expect(render(true)).toContain('aria-label="Distance over the plan. Planned 30.0 km over 3 weeks. Completed 8.0 km so far."');
  });
});
