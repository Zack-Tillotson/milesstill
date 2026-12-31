import { describe, expect, it } from "vitest";
import { createElement } from "react";
import { DiaryDayView, type DiaryDayViewProps } from "./DiaryDayView";
import { renderForTest } from "../../memory/renderForTest";

const html = (props: DiaryDayViewProps = {}) => renderForTest(createElement(DiaryDayView, props));

describe("DiaryDayView", () => {
  it("is the diary entry for a day, and says what the entry is for", () => {
    const out = html();
    expect(out).toContain("Diary entry");
    expect(out).toContain("How the day felt, in your own words, with photos if you like.");
    expect(out).toContain('aria-labelledby="diary-day-heading"');
  });

  it("opens on today, which cannot be after today, with the title for today", () => {
    const out = html();
    expect(out).toMatch(/<input[^>]*type="date"[^>]*max="\d{4}-\d{2}-\d{2}"/);
    expect(out).toContain("How you feel today");
  });

  it("opens on the day it is given, with the title for that day", () => {
    expect(html({ initialDate: "2027-01-04" })).toContain("How you felt on");
  });

  it("offers to add an entry when the day has none", () => {
    const out = html();
    expect(out).toContain("Add how you feel, and what the day was like.");
    expect(out).toContain('aria-label="Add how you feel today"');
  });

  it("shows the injuries panel the app passes in, under the entry", () => {
    const out = html({ injuries: createElement("p", null, "Injuries panel") });
    expect(out).toContain("Injuries panel");
    expect(out.indexOf("Injuries panel")).toBeGreaterThan(out.indexOf("How you feel today"));
  });
});
