import { describe, expect, it } from "vitest";
import type { ImportedStrengthSession, StrengthSession } from "@milesstill/training/model";
import { planStrengthWrites, type KnownStrength } from "./strengthWrites";

const NOW = 1_800_000_000_000;
const imported = (externalId: string, over: Partial<ImportedStrengthSession> = {}): ImportedStrengthSession => ({
  externalId,
  startTime: 1,
  date: "2026-12-16",
  durationSeconds: 2640,
  zone: 2,
  totalSets: 24,
  totalReps: 240,
  activityTypeKey: "strength_training",
  ...over,
});
let n = 0;
const newId = () => `id-${++n}`;
const known = (...entries: KnownStrength[]) => new Map(entries.map((e) => [e.session.externalId as string, e]));
const existing = (externalId: string, over: Partial<StrengthSession> = {}): KnownStrength => ({
  id: "old-1",
  date: "2026-12-16",
  session: { id: "old-1", athleteId: "ath", date: "2026-12-16", source: "garmin", externalId, durationSeconds: 2640, zone: 2, totalSets: 24, totalReps: 240, activityTypeKey: "strength_training", createdAt: 1, updatedAt: 1, ...over },
});

describe("planStrengthWrites", () => {
  it("creates a Garmin session for a new activity, at its own path and not in the runs", () => {
    const plan = planStrengthWrites({ athleteId: "ath", sessions: [imported("9")], known: known(), now: NOW, newId });
    expect(plan.created).toBe(1);
    const [[path, session]] = Object.entries(plan.writes);
    expect(path).toMatch(/^strengthSessions\/ath\/2026-12-16\/id-/);
    expect(session).toMatchObject({ athleteId: "ath", source: "garmin", externalId: "9", durationSeconds: 2640, activityTypeKey: "strength_training", createdAt: NOW, updatedAt: NOW });
    expect(session).not.toHaveProperty("distanceMetres");
  });

  it("writes a repeat in the same batch once", () => {
    const plan = planStrengthWrites({ athleteId: "ath", sessions: [imported("9"), imported("9")], known: known(), now: NOW, newId });
    expect(Object.keys(plan.writes)).toHaveLength(1);
  });

  it("writes nothing when a known session has not changed", () => {
    const plan = planStrengthWrites({ athleteId: "ath", sessions: [imported("9")], known: known(existing("9")), now: NOW, newId });
    expect(plan).toEqual({ writes: {}, created: 0, updated: 0 });
  });

  it("updates a known session from Garmin, keeping its id, day and creation time", () => {
    const plan = planStrengthWrites({ athleteId: "ath", sessions: [imported("9", { durationSeconds: 3000, totalSets: 30 })], known: known(existing("9")), now: NOW, newId });
    expect(plan.updated).toBe(1);
    expect(plan.created).toBe(0);
    expect(plan.writes["strengthSessions/ath/2026-12-16/old-1"]).toMatchObject({ id: "old-1", durationSeconds: 3000, totalSets: 30, createdAt: 1, updatedAt: NOW });
  });

  it("drops a figure that Garmin no longer sends, so the session follows Garmin", () => {
    const plan = planStrengthWrites({ athleteId: "ath", sessions: [imported("9", { totalReps: undefined })], known: known(existing("9")), now: NOW, newId });
    expect(plan.writes["strengthSessions/ath/2026-12-16/old-1"]).not.toHaveProperty("totalReps");
  });
});
