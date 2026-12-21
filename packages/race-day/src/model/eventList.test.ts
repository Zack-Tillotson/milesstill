import { describe, expect, it } from "vitest";
import { ownerComments, sortCheckIns, sortRaceEvents } from "./eventList";
import type { CheckIn, RaceComment, RaceEvent } from "./records";

const base = { athleteId: "a1", linkId: "l", shareFields: { notes: false, checkIns: false }, commentsEnabled: true, active: true, deactivatesAt: 0 };
const event = (id: string, date: string, createdAt: number): RaceEvent => ({ ...base, id, name: id, date, createdAt });

describe("sortRaceEvents", () => {
  it("puts the newest race first, and breaks a tie by when it was made", () => {
    const sorted = sortRaceEvents([event("old", "2026-05-01", 1), event("soon", "2027-01-10", 2), event("same-new", "2026-05-01", 9)]);
    expect(sorted.map((e) => e.id)).toEqual(["soon", "same-new", "old"]);
  });

  it("does not change the list it was given", () => {
    const input = [event("a", "2026-01-01", 1), event("b", "2027-01-01", 2)];
    sortRaceEvents(input);
    expect(input.map((e) => e.id)).toEqual(["a", "b"]);
  });
});

describe("sortCheckIns", () => {
  it("orders check-ins by time", () => {
    const checkIns: CheckIn[] = [
      { id: "b", time: 20, note: "later", source: "manual" },
      { id: "a", time: 10, note: "earlier", source: "manual" },
    ];
    expect(sortCheckIns(checkIns).map((c) => c.id)).toEqual(["a", "b"]);
  });
});

describe("ownerComments", () => {
  it("keeps visible and hidden comments for the athlete, drops deleted ones, and orders by time", () => {
    const comment = (id: string, status: RaceComment["status"], createdAt: number): RaceComment => ({
      id,
      eventId: "e",
      authorName: id,
      text: "t",
      status,
      createdAt,
    });
    const result = ownerComments([comment("c", "visible", 3), comment("x", "deleted", 1), comment("h", "hidden", 2)]);
    expect(result.map((c) => c.id)).toEqual(["h", "c"]);
  });
});
