import { describe, expect, it } from "vitest";
import { checkInsFromValue, commentsFromValue, eventFromValue, eventsFromValue } from "./mapping";

const eventRecord = (overrides: Record<string, unknown> = {}) => ({
  name: "Coastal Marathon",
  date: "2027-10-10",
  linkId: "6f1c2a3e-1111-4444-8888-aaaaaaaaaaaa",
  shareFields: { notes: true, checkIns: false },
  commentsEnabled: true,
  active: true,
  deactivatesAt: 1,
  createdAt: 5,
  ...overrides,
});

describe("eventFromValue race settings", () => {
  it("reads the unit and the goals, and drops a unit that is not miles or kilometers", () => {
    const event = eventFromValue("ath1", "e1", eventRecord({ units: "km", goalDistanceMetres: 42_195, goalPaceSecondsPerKm: 312 }));
    expect(event).toMatchObject({ units: "km", goalDistanceMetres: 42_195, goalPaceSecondsPerKm: 312 });
    expect(eventFromValue("ath1", "e1", eventRecord({ units: "yards" }))).not.toHaveProperty("units");
  });

  it("leaves the settings off when none are stored", () => {
    const event = eventFromValue("ath1", "e1", eventRecord()) ?? {};
    expect(event).not.toHaveProperty("units");
    expect(event).not.toHaveProperty("goalDistanceMetres");
    expect(event).not.toHaveProperty("goalPaceSecondsPerKm");
  });
});

describe("eventFromValue", () => {
  it("reads a stored event and sets its id and athlete from the path", () => {
    expect(eventFromValue("ath1", "e1", eventRecord({ coachNotes: "Gels at 30" }))).toEqual({
      id: "e1",
      athleteId: "ath1",
      name: "Coastal Marathon",
      date: "2027-10-10",
      coachNotes: "Gels at 30",
      linkId: "6f1c2a3e-1111-4444-8888-aaaaaaaaaaaa",
      shareFields: { notes: true, checkIns: false },
      commentsEnabled: true,
      active: true,
      deactivatesAt: 1,
      createdAt: 5,
    });
  });

  it("drops the check-ins that sit under the event", () => {
    expect(eventFromValue("ath1", "e1", { ...eventRecord(), checkIns: { c1: { time: 1 } } })).not.toHaveProperty("checkIns");
  });

  it("drops an event with a bad date, a missing link, or a non-boolean switch", () => {
    expect(eventFromValue("a", "e", eventRecord({ date: "2027-02-30" }))).toBeNull();
    expect(eventFromValue("a", "e", eventRecord({ linkId: undefined }))).toBeNull();
    expect(eventFromValue("a", "e", eventRecord({ active: "yes" }))).toBeNull();
    expect(eventFromValue("a", "e", null)).toBeNull();
  });

  it("treats a missing sharing switch as off, so nothing is shared by mistake", () => {
    const event = eventFromValue("a", "e", eventRecord({ shareFields: {} }));
    expect(event?.shareFields).toEqual({ notes: false, checkIns: false });
  });
});

describe("eventsFromValue", () => {
  it("lists the valid events, newest race first, and skips the rest", () => {
    const events = eventsFromValue("ath1", {
      older: eventRecord({ date: "2026-05-01" }),
      soon: eventRecord({ date: "2027-01-10" }),
      broken: { name: 3 },
    });
    expect(events.map((e) => e.id)).toEqual(["soon", "older"]);
  });

  it("returns nothing when there are no events", () => {
    expect(eventsFromValue("ath1", null)).toEqual([]);
  });
});

describe("checkInsFromValue", () => {
  it("reads manual check-ins in time order, with the place when there is one", () => {
    const checkIns = checkInsFromValue({
      b: { time: 20, note: "Later", source: "manual" },
      a: { time: 10, note: "Earlier", place: "Mile 6", source: "manual" },
    });
    expect(checkIns).toEqual([
      { id: "a", time: 10, note: "Earlier", place: "Mile 6", source: "manual" },
      { id: "b", time: 20, note: "Later", source: "manual" },
    ]);
  });

  it("drops a check-in without a time or a note", () => {
    expect(checkInsFromValue({ x: { note: "no time" }, y: { time: 1 } })).toEqual([]);
  });
});

describe("commentsFromValue", () => {
  const comment = (status: unknown, createdAt = 1) => ({ authorName: "Sam", text: "Go", status, createdAt });

  it("keeps visible and hidden comments for the athlete, and leaves out deleted ones", () => {
    const comments = commentsFromValue("e1", {
      c1: comment("visible", 3),
      c2: comment("hidden", 2),
      c3: comment("deleted", 1),
    });
    expect(comments.map((c) => [c.id, c.status])).toEqual([
      ["c2", "hidden"],
      ["c1", "visible"],
    ]);
    expect(comments[0].eventId).toBe("e1");
  });

  it("drops a comment with an unknown status", () => {
    expect(commentsFromValue("e1", { c1: comment("pending") })).toEqual([]);
  });
});
