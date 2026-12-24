import { describe, expect, it } from "vitest";
import { createElement } from "react";
import { renderForTest } from "../../memory/renderForTest";
import { StrengthLogView } from "./StrengthLogView";

const view = (props: Partial<React.ComponentProps<typeof StrengthLogView>> = {}) =>
  renderForTest(createElement(StrengthLogView, { backHref: "/app/", ...props }));

describe("StrengthLogView", () => {
  it("is a form for a new session, on the day asked for", () => {
    const html = view({ date: "2027-01-05" });
    expect(html).toContain("Add a strength session");
    expect(html).toContain('value="2027-01-05"');
    expect(html).toContain("Log session");
    expect(html).toContain('href="/app/"');
  });

  it("asks for a time, and for a zone, sets and reps as options, and for no distance", () => {
    const html = view();
    expect(html).toContain("Time");
    expect(html).toContain("Sets (optional)");
    expect(html).toContain("Reps (optional)");
    expect(html).toContain("Heart-rate zone (optional)");
    expect(html).not.toMatch(/Distance|Pace/);
  });

  it("has no remove button for a new session", () => {
    expect(view()).not.toContain("Remove session");
  });

  it("waits for the session when it is opened to edit one", () => {
    expect(view({ date: "2027-01-05", sessionId: "s1" })).toContain("Loading the session");
  });
});
