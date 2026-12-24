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
const entry = (overrides: Partial<WeekEntry> = {}): WeekEntry => ({ key: "k", date: "2027-01-05", workout, logs: [], sessions: [], status: "today", ...overrides });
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

describe("WeekEntryCard for strength (D-123)", () => {
  const lift: PlannedWorkout = { id: "w2", planId: "p", athleteId: "ath", date: "2027-01-05", title: "Strength", type: "strength", durationSeconds: 2700 };
  const session = { id: "s1", athleteId: "ath", date: "2027-01-05", source: "manual" as const, durationSeconds: 2640, totalSets: 24, totalReps: 240, name: "Full body", createdAt: 1, updatedAt: 1 };
  const strengthHref = (date: string, id?: string) => `/app/strength/?d=${date}${id ? `&s=${id}` : ""}`;

  it("is a strength card: no run figures, and no offer to add a run", () => {
    const html = card(entry({ workout: lift, status: "today" }), { strengthHref });
    expect(html).toContain("Strength");
    expect(html).not.toContain("Add this run by hand");
    expect(html).not.toContain("Pace");
  });

  it("offers to log the session until one is logged", () => {
    const html = card(entry({ workout: lift, status: "today" }), { strengthHref });
    expect(html).toContain("Log this session");
    expect(html).toContain('href="/app/strength/?d=2027-01-05"');
  });

  it("shows the session's figures, and an edit link for one logged by hand", () => {
    const html = card(entry({ workout: lift, sessions: [session], status: "done" }), { strengthHref });
    expect(html).toContain("Full body");
    expect(html).toContain("24");
    expect(html).toContain("Edit this session");
    expect(html).toContain('href="/app/strength/?d=2027-01-05&amp;s=s1"');
    expect(html).not.toContain("Log this session");
  });

  it("shows no links to a coach", () => {
    const html = card(entry({ workout: lift, sessions: [session], status: "done" }), { strengthHref, readOnly: true });
    expect(html).toContain("Full body");
    expect(html).not.toContain("Edit this session");
    expect(html).not.toContain("Log this session");
  });

  it("shows a session logged on a day with no workout, as a strength session and not a run", () => {
    const html = card(entry({ workout: null, sessions: [session], status: "done" }), { strengthHref });
    expect(html).toContain("Strength session");
    expect(html).not.toContain("Your run");
  });
});
