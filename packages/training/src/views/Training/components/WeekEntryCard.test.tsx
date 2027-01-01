import { describe, expect, it } from "vitest";
import { createElement } from "react";
import { renderForTest } from "../../../memory/renderForTest";
import { WeekEntryCard } from "./WeekEntryCard";
import type { PlannedWorkout, RunLog } from "../../../model/records";
import type { WeekEntry } from "../../../model/weekList";

const workout: PlannedWorkout = { id: "w1", athleteId: "ath", date: "2027-01-05", title: "Easy run", type: "easy", distanceMetres: 8000, durationSeconds: 2700, zone: 2 };
const garminLog: RunLog = {
  id: "g1", athleteId: "ath", date: "2027-01-05", source: "garmin", distanceMetres: 8100, durationSeconds: 2680,
  externalId: "x", original: { distanceMetres: 8100, durationSeconds: 2680 }, createdAt: 1, updatedAt: 1,
};
const entry = (overrides: Partial<WeekEntry> = {}): WeekEntry => ({ key: "k", date: "2027-01-05", workout, logs: [], sessions: [], status: "today", ...overrides });
const detailHref = (id: string) => `/app/workout/?w=${id}`;
const card = (e: WeekEntry, props: object = {}) => renderForTest(createElement(WeekEntryCard, { entry: e, detailHref, ...props }));

describe("WeekEntryCard", () => {
  it("opens the workout in full from the title and from a link, and keeps the run actions off the card", () => {
    const html = card(entry());
    expect(html).toContain('href="/app/workout/?w=w1"');
    expect(html).toContain("Open workout");
    expect(html).not.toContain("Add this run by hand");
    expect(html).not.toContain("Edit this run");
    expect(html).not.toContain("How did it feel?");
  });

  it("shows what is planned, in one line, for a run that has not happened", () => {
    const html = card(entry());
    expect(html).toContain("Plan: ");
    expect(html).toContain("Z2 Easy");
  });

  it("says in one line whether a run matched its plan", () => {
    const html = card(entry({ logs: [garminLog], status: "done" }));
    expect(html).toContain("Ran ");
    expect(html).toContain("On plan");
  });

  it("calls a run that stops well short cut short", () => {
    const short: RunLog = { ...garminLog, distanceMetres: 3000, durationSeconds: 1000 };
    expect(card(entry({ logs: [short], status: "done" }))).toContain("Cut short");
  });

  it("only notes a different heart-rate zone, softly, and leaves the verdict alone", () => {
    const html = card(entry({ logs: [{ ...garminLog, zone: 3 }], status: "done" }));
    expect(html).toContain("On plan");
    expect(html).toContain("The plan had zone 2");
    expect(card(entry({ logs: [{ ...garminLog, zone: 2 }], status: "done" }))).not.toContain("The plan had zone");
  });

  it("shows how the day felt, read only, with the scale's words", () => {
    expect(card(entry({ logs: [garminLog], status: "done" }), { notes: { feeling: 7 } })).toContain("7 · Good day");
  });
});

describe("WeekEntryCard for strength (D-123)", () => {
  const lift: PlannedWorkout = { id: "w2", athleteId: "ath", date: "2027-01-05", title: "Strength", type: "strength", durationSeconds: 2700 };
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

  it("shows a session logged on a day with no workout, as a strength session and not a run", () => {
    const html = card(entry({ workout: null, sessions: [session], status: "done" }), { strengthHref });
    expect(html).toContain("Strength session");
    expect(html).not.toContain("Your run");
  });
});
