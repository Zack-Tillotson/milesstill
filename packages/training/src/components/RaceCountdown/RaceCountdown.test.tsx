import { describe, expect, it } from "vitest";
import { createElement } from "react";
import { renderForTest } from "../../memory/renderForTest";
import { RaceCountdown } from "./RaceCountdown";

const today = "2027-03-10";

describe("RaceCountdown", () => {
  it("says how many days are left, with the race's name and date", () => {
    const html = renderForTest(createElement(RaceCountdown, { race: { name: "Coastal Marathon", date: "2027-03-31" }, today }));
    expect(html).toContain("21 days to Coastal Marathon");
    expect(html).toContain("Wednesday 31 March 2027");
  });

  it("says one day on the day before the race", () => {
    const html = renderForTest(createElement(RaceCountdown, { race: { name: "Coastal Marathon", date: "2027-03-11" }, today }));
    expect(html).toContain("1 day to Coastal Marathon");
  });

  it("says the race is today", () => {
    const html = renderForTest(createElement(RaceCountdown, { race: { name: "Coastal Marathon", date: today }, today }));
    expect(html).toContain("Coastal Marathon is today");
  });

  it("says how long ago the race was, once the day has passed", () => {
    const html = renderForTest(createElement(RaceCountdown, { race: { name: "Coastal Marathon", date: "2027-03-06" }, today }));
    expect(html).toContain("Coastal Marathon was 4 days ago");
  });

  it("says that no race is saved yet", () => {
    const html = renderForTest(createElement(RaceCountdown, { race: null, today }));
    expect(html).toContain("No race saved yet");
  });
});
