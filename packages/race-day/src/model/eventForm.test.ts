import { describe, expect, it } from "vitest";
import { draftFromEvent, MAX_COACH_NOTES_LENGTH, MAX_EVENT_NAME_LENGTH, newEventDraft, validateEventDraft } from "./eventForm";
import { raceDeactivationAt, type RaceEvent } from "./records";

const valid = { ...newEventDraft(), name: "  Coastal Marathon ", date: "2027-10-10", coachNotes: "  Gels at 30 km  " };

describe("newEventDraft", () => {
  it("shares nothing with followers, and starts with comments and the link on", () => {
    expect(newEventDraft()).toEqual({
      name: "",
      date: "",
      coachNotes: "",
      shareNotes: false,
      shareCheckIns: false,
      commentsEnabled: true,
      active: true,
    });
  });
});

describe("validateEventDraft", () => {
  it("builds the save input with trimmed text and the sharing choices", () => {
    expect(validateEventDraft({ ...valid, shareNotes: true })).toEqual({
      ok: true,
      value: {
        name: "Coastal Marathon",
        date: "2027-10-10",
        coachNotes: "Gels at 30 km",
        shareFields: { notes: true, checkIns: false },
        commentsEnabled: true,
        active: true,
      },
    });
  });

  it("needs a name and a real date", () => {
    expect(validateEventDraft({ ...valid, name: " " })).toEqual({ ok: false, errors: { name: "Enter the race name." } });
    expect(validateEventDraft({ ...valid, date: "2027-02-30" })).toEqual({ ok: false, errors: { date: "Enter the race date." } });
  });

  it("limits the name and the coach notes", () => {
    expect(validateEventDraft({ ...valid, name: "n".repeat(MAX_EVENT_NAME_LENGTH + 1) })).toEqual({
      ok: false,
      errors: { name: "Use 120 characters or fewer." },
    });
    expect(validateEventDraft({ ...valid, coachNotes: "x".repeat(MAX_COACH_NOTES_LENGTH + 1) })).toEqual({
      ok: false,
      errors: { coachNotes: "Use 2000 characters or fewer." },
    });
  });
});

describe("draftFromEvent", () => {
  it("reads an event back into the form, with blank notes when there are none", () => {
    const event: RaceEvent = {
      id: "e1",
      athleteId: "a1",
      name: "Ridge",
      date: "2027-03-01",
      linkId: "link",
      shareFields: { notes: false, checkIns: true },
      commentsEnabled: false,
      active: false,
      deactivatesAt: raceDeactivationAt("2027-03-01"),
      createdAt: 1,
    };
    expect(draftFromEvent(event)).toEqual({
      name: "Ridge",
      date: "2027-03-01",
      coachNotes: "",
      shareNotes: false,
      shareCheckIns: true,
      commentsEnabled: false,
      active: false,
    });
  });
});
