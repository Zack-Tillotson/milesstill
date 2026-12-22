import { describe, expect, it } from "vitest";
import { createElement } from "react";
import { DayCheckInView } from "./DayCheckInView";
import { renderForTest } from "../../memory/renderForTest";

describe("DayCheckInView", () => {
  const html = () => renderForTest(createElement(DayCheckInView));

  it("is a section named How you feel, and tells the athlete the coach can see it", () => {
    const out = html();
    expect(out).toContain("How you feel");
    expect(out).toContain("Your coach can see it.");
    expect(out).toContain('aria-labelledby="check-in-heading"');
  });

  it("opens on today, which cannot be after today, with the title for today", () => {
    const out = html();
    expect(out).toMatch(/<input[^>]*type="date"[^>]*max="\d{4}-\d{2}-\d{2}"/);
    expect(out).toContain("How you feel today");
  });

  it("offers to add a note, and says what it is for", () => {
    const out = html();
    expect(out).toContain("Add how you feel, or a note for your coach.");
    expect(out).toContain('aria-label="Add how you feel today"');
  });
});
