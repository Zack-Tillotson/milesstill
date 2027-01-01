import { describe, expect, it } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { MilesStillProvider } from "@milesstill/core";
import { PlanProgressPreview } from "./PlanProgressPreview";

const render = () => renderToStaticMarkup(createElement(MilesStillProvider, { children: createElement(PlanProgressPreview) }));

describe("PlanProgressPreview", () => {
  it("shows the plan's graph, and a read-only strip of every week of the 26-week plan", () => {
    const html = render();
    expect(html).toContain("<svg");
    expect(html).toContain("Sample plan, Marathon build, 26 weeks");
    expect(html).toContain("This week");
    expect(html.match(/role="group"/g)).toHaveLength(26);
    expect(html).not.toContain("<button");
  });

  it("reads the same every time, because its dates are fixed", () => {
    expect(render()).toBe(render());
  });
});
