import { describe, expect, it } from "vitest";
import { deactivationStatement, linkStatusOf } from "./deactivation";
import { raceDeactivationAt } from "./records";

const endsOn = (date: string) => ({ active: true, deactivatesAt: raceDeactivationAt(date) });

describe("deactivationStatement", () => {
  it("says the link stops working on the deactivation date, in words", () => {
    // The event is on 26 September, so the link works through 26 October and stops at the start of 27 October.
    expect(deactivationStatement(endsOn("2027-09-26"), Date.UTC(2027, 8, 1))).toBe("This link stops working on 27 October 2027.");
  });

  it("uses the clamped day for a shorter month", () => {
    expect(deactivationStatement(endsOn("2027-01-31"), 0)).toBe("This link stops working on 1 March 2027.");
  });

  it("crosses a year end", () => {
    expect(deactivationStatement(endsOn("2026-12-20"), 0)).toBe("This link stops working on 21 January 2027.");
  });

  it("switches to the past tense once the day has come", () => {
    const event = endsOn("2027-09-26");
    expect(deactivationStatement(event, event.deactivatesAt - 1)).toBe("This link stops working on 27 October 2027.");
    expect(deactivationStatement(event, event.deactivatesAt)).toBe("This link stopped working on 27 October 2027.");
  });
});

describe("linkStatusOf", () => {
  const event = endsOn("2027-09-26");

  it("is active while on and before the end", () => {
    expect(linkStatusOf(event, event.deactivatesAt - 1)).toBe("active");
  });

  it("is off when the athlete has switched it off, before the end", () => {
    expect(linkStatusOf({ ...event, active: false }, 0)).toBe("off");
  });

  it("is ended once the end has passed, whether or not it was on", () => {
    expect(linkStatusOf(event, event.deactivatesAt)).toBe("ended");
    expect(linkStatusOf({ ...event, active: false }, event.deactivatesAt + 1)).toBe("ended");
  });
});
