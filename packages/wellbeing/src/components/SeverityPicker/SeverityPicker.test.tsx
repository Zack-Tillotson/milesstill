import { describe, expect, it } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { MilesStillProvider } from "@milesstill/core";
import { SeverityPicker } from "./SeverityPicker";
import { SEVERITY_HINTS, SEVERITY_LABELS, SEVERITIES } from "../../model/records";

const html = (props: Partial<Parameters<typeof SeverityPicker>[0]> = {}) =>
  renderToStaticMarkup(createElement(MilesStillProvider, { children: createElement(SeverityPicker, { value: null, onChange: () => undefined, ...props }) }));

describe("SeverityPicker", () => {
  it("offers the three steps as radio buttons, each with a line on what it means", () => {
    const out = html();
    expect(out.match(/type="radio"/g)).toHaveLength(3);
    for (const severity of SEVERITIES) {
      expect(out).toContain(SEVERITY_LABELS[severity]);
      expect(out).toContain(SEVERITY_HINTS[severity]);
    }
  });

  it("checks the chosen step only", () => {
    const out = html({ value: "managing" });
    expect(out.match(/checked=""/g)).toHaveLength(1);
    expect(out).toMatch(/value="managing"[^>]*checked=""|checked=""[^>]*value="managing"/);
  });

  it("shows an error", () => {
    expect(html({ error: "Choose how it is now." })).toContain("Choose how it is now.");
  });
});
