import { describe, expect, it } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { MilesStillProvider } from "@milesstill/core";
import { SeverityBadge } from "./SeverityBadge";
import { SEVERITIES, SEVERITY_LABELS } from "../../model/records";

const html = (severity: (typeof SEVERITIES)[number]) =>
  renderToStaticMarkup(createElement(MilesStillProvider, { children: createElement(SeverityBadge, { severity }) }));

describe("SeverityBadge", () => {
  it("says the step in words, and draws an icon, so it is never colour alone", () => {
    for (const severity of SEVERITIES) {
      const out = html(severity);
      expect(out).toContain(SEVERITY_LABELS[severity]);
      expect(out).toContain("<svg");
      expect(out).toContain('aria-hidden="true"');
    }
  });

  it("uses a different colour for each step", () => {
    const colours = SEVERITIES.map((s) => /--badge-bg:([^;"]+)/.exec(html(s))?.[1] ?? "");
    expect(colours).toEqual(["var(--mantine-color-info-light)", "var(--mantine-color-warning-light)", "var(--mantine-color-error-light)"]);
  });
});
