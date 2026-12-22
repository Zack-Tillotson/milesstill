import { describe, expect, it } from "vitest";
import { createElement } from "react";
import { renderForTest } from "../../../memory/renderForTest";
import { WeekEntryCard } from "./WeekEntryCard";
import type { PlannedWorkout, RunLog } from "../../../model/records";
import type { WeekEntry } from "../../../model/weekList";

const workout: PlannedWorkout = { id: "w1", planId: "p", athleteId: "ath", date: "2027-01-05", title: "Easy run", type: "easy", distanceMetres: 8000, durationSeconds: 2700 };
const garminLog: RunLog = {
  id: "g1", athleteId: "ath", date: "2027-01-05", source: "garmin", distanceMetres: 8100, durationSeconds: 2680,
  externalId: "x", original: { distanceMetres: 8100, durationSeconds: 2680 }, createdAt: 1, updatedAt: 1,
};
const entry = (overrides: Partial<WeekEntry> = {}): WeekEntry => ({ key: "k", date: "2027-01-05", workout, logs: [], status: "today", ...overrides });
const card = (e: WeekEntry, props: object = {}) =>
  renderForTest(createElement(WeekEntryCard, { athleteId: "ath", entry: e, readOnly: false, logHref: (id: string) => `/app/log/?w=${id}`, ...props }));

describe("WeekEntryCard", () => {
  it("offers adding a run by hand as a quiet link, not a button, because the run is expected from Garmin", () => {
    const html = card(entry());
    expect(html).toContain("Add this run by hand");
    expect(html).toContain('href="/app/log/?w=w1"');
    expect(html).not.toContain("Log this run");
    expect(html).not.toMatch(/<button[^>]*>[^<]*Add this run by hand/);
  });

  it("does not offer it once a run is there, or to a coach, or for a rest day", () => {
    expect(card(entry({ logs: [garminLog], status: "done" }))).not.toContain("by hand");
    expect(card(entry(), { readOnly: true })).not.toContain("by hand");
    expect(card(entry({ workout: { ...workout, type: "rest" } }))).not.toContain("by hand");
  });

  it("leads with how it felt for a run that is due, so the athlete can say how it went before it arrives", () => {
    const html = card(entry(), { onSaveNotes: async () => undefined });
    expect(html).toContain("How it felt");
    expect(html).toContain("The run is not imported yet");
  });

  it("says where a logged run came from", () => {
    expect(card(entry({ logs: [garminLog], status: "done" }))).toContain("From Garmin");
  });
});
