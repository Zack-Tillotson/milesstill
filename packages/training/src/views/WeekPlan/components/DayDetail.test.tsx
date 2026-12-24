import { describe, expect, it } from "vitest";
import { createElement } from "react";
import { renderForTest } from "../../../memory/renderForTest";
import { DayDetail } from "./DayDetail";
import type { PlannedWorkout, RunLog, StrengthSession } from "../../../model/records";

const DATE = "2027-01-05";
const lift: PlannedWorkout = { id: "w-lift", planId: "p", athleteId: "ath", date: DATE, title: "Strength", type: "strength", durationSeconds: 2700 };
const easy: PlannedWorkout = { id: "w-easy", planId: "p", athleteId: "ath", date: DATE, title: "Easy run", type: "easy", distanceMetres: 8000, durationSeconds: 2700 };
const run: RunLog = { id: "r1", athleteId: "ath", date: DATE, source: "manual", distanceMetres: 8000, durationSeconds: 2700, createdAt: 1, updatedAt: 1 };
const session: StrengthSession = { id: "s1", athleteId: "ath", date: DATE, source: "manual", durationSeconds: 2640, totalSets: 24, totalReps: 240, name: "Full body", createdAt: 1, updatedAt: 1 };
const strengthHref = (date: string, id?: string) => `/app/strength/?d=${date}${id ? `&s=${id}` : ""}`;

const day = (props: Partial<React.ComponentProps<typeof DayDetail>>) =>
  renderForTest(createElement(DayDetail, { athleteId: "ath", date: DATE, status: "planned", workouts: [], logs: [], readOnly: false, strengthHref, ...props }));

describe("DayDetail with strength (D-123)", () => {
  it("describes a strength-only day as strength, and offers to log the session, not a run", () => {
    const html = day({ workouts: [lift], status: "missed" });
    expect(html).toContain("Missed. No strength session was logged for this day.");
    expect(html).toContain("Log this session");
    expect(html).not.toContain("Log this run");
    expect(html).not.toContain("Pace");
  });

  it("says a strength session was logged when one is", () => {
    const html = day({ workouts: [lift], sessions: [session], status: "done" });
    expect(html).toContain("Strength session logged.");
    expect(html).toContain("Full body");
    expect(html).toContain("Edit this session");
    expect(html).not.toContain("Log this session");
  });

  it("keeps the run wording on a day with a run, and shows the session beside it", () => {
    const html = day({ workouts: [easy, lift], logs: [run], sessions: [session], status: "done" });
    expect(html).toContain("Run logged.");
    expect(html).toContain("Your run");
    expect(html).toContain("Full body");
  });

  it("offers adding a strength session on any day, and shows a coach no links", () => {
    expect(day({ workouts: [easy] })).toContain("Add a strength session");
    const coach = day({ workouts: [lift], sessions: [session], readOnly: true, status: "done" });
    expect(coach).toContain("Full body");
    expect(coach).not.toContain("Edit this session");
    expect(coach).not.toContain("Add a strength session");
    expect(coach).not.toContain("Log this session");
  });

  it("does not edit a Garmin session here", () => {
    const html = day({ sessions: [{ ...session, source: "garmin", externalId: "9", activityTypeKey: "strength_training" }], status: "done" });
    expect(html).toContain("Garmin import");
    expect(html).not.toContain("Edit this session");
  });
});
