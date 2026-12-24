import { describe, it } from "vitest";
import { assertFails, assertSucceeds } from "@firebase/rules-unit-testing";
import { get, ref, remove, set } from "firebase/database";
import { ATHLETE, claims, COACH, OTHER_ATHLETE, OTHER_COACH, relationship, useRulesEnv } from "./helpers";

const t = useRulesEnv();
const DAY = "2026-12-20";

const session = (overrides: Record<string, unknown> = {}) => ({
  id: "s-1",
  athleteId: ATHLETE,
  date: DAY,
  source: "manual",
  durationSeconds: 2700,
  createdAt: 1,
  updatedAt: 1,
  ...overrides,
});
const garmin = (overrides: Record<string, unknown> = {}) =>
  session({ source: "garmin", externalId: "21000000009", activityTypeKey: "strength_training", ...overrides });
const sessionPath = (day = DAY, id = "s-1", athlete = ATHLETE) => `strengthSessions/${athlete}/${day}/${id}`;

// Strength sessions sit beside runs, never inside them (D-123).
describe("strength sessions are read by the athlete and their active coach", () => {
  it("lets the athlete and their active coach read a session", async () => {
    await t.seed({ ...relationship(COACH, ATHLETE), [sessionPath()]: session() });
    await assertSucceeds(get(ref(t.as(ATHLETE, claims.athlete), sessionPath())));
    await assertSucceeds(get(ref(t.as(COACH, claims.coach), sessionPath())));
  });

  it("refuses a different coach, a different athlete, a suspended coach, and a signed-out visitor", async () => {
    await t.seed({ ...relationship(COACH, ATHLETE), [sessionPath()]: session() });
    await assertFails(get(ref(t.as(OTHER_COACH, claims.coach), sessionPath())));
    await assertFails(get(ref(t.as(OTHER_ATHLETE, claims.athlete), sessionPath())));
    await assertFails(get(ref(t.as(COACH, claims.suspendedCoach), sessionPath())));
    await assertFails(get(ref(t.anon(), sessionPath())));
  });
});

describe("the athlete logs, edits and deletes their own manual sessions", () => {
  it("lets the athlete create, edit and delete a manual session", async () => {
    const db = t.as(ATHLETE, claims.athlete);
    await assertSucceeds(set(ref(db, sessionPath()), session()));
    await assertSucceeds(set(ref(db, sessionPath()), session({ durationSeconds: 3000, name: "Legs", totalSets: 20, totalReps: 180, zone: 2, updatedAt: 2 })));
    await assertSucceeds(remove(ref(db, sessionPath())));
  });

  it("refuses a coach, another athlete and a signed-out visitor writing a session", async () => {
    await t.seed({ ...relationship(COACH, ATHLETE) });
    await assertFails(set(ref(t.as(COACH, claims.coach), sessionPath()), session()));
    await assertFails(set(ref(t.as(OTHER_ATHLETE, claims.athlete), sessionPath()), session()));
    await assertFails(set(ref(t.anon(), sessionPath()), session()));
  });

  it("keeps a session out of the runs: it needs no distance, and has none", async () => {
    const db = t.as(ATHLETE, claims.athlete);
    await assertSucceeds(set(ref(db, sessionPath()), session()));
    await assertFails(set(ref(db, sessionPath("2026-12-21", "s-2")), session({ id: "s-2", date: "2026-12-21", distanceMetres: 5000 })));
  });

  it("limits the fields and their ranges", async () => {
    const db = t.as(ATHLETE, claims.athlete);
    await assertFails(set(ref(db, sessionPath()), session({ durationSeconds: 0 })));
    await assertFails(set(ref(db, sessionPath()), session({ durationSeconds: 21601 })));
    await assertFails(set(ref(db, sessionPath()), session({ name: "n".repeat(81) })));
    await assertFails(set(ref(db, sessionPath()), session({ zone: 6 })));
    await assertFails(set(ref(db, sessionPath()), session({ totalSets: 1.5 })));
    await assertFails(set(ref(db, sessionPath()), session({ totalReps: 10001 })));
    await assertFails(set(ref(db, sessionPath()), session({ averageHeartRate: 10 })));
    await assertFails(set(ref(db, sessionPath()), session({ isImported: true })));
  });

  it("refuses a session whose id, athlete or date differ from its path", async () => {
    const db = t.as(ATHLETE, claims.athlete);
    await assertFails(set(ref(db, sessionPath()), session({ id: "other" })));
    await assertFails(set(ref(db, sessionPath()), session({ athleteId: OTHER_ATHLETE })));
    await assertFails(set(ref(db, sessionPath()), session({ date: "2026-12-21" })));
  });

  it("refuses Garmin fields on a manual session, and a missing key on a Garmin one", async () => {
    const db = t.as(ATHLETE, claims.athlete);
    await assertFails(set(ref(db, sessionPath()), session({ externalId: "x" })));
    await t.seed({ [sessionPath()]: garmin() });
    // A Garmin session cannot be created, or its source changed, by the athlete.
    await assertFails(set(ref(db, sessionPath("2026-12-22", "s-9")), garmin({ id: "s-9", date: "2026-12-22" })));
    await assertFails(set(ref(db, sessionPath()), garmin({ source: "manual" })));
  });

  it("refuses the athlete deleting a Garmin session", async () => {
    await t.seed({ [sessionPath()]: garmin() });
    await assertFails(remove(ref(t.as(ATHLETE, claims.athlete), sessionPath())));
  });

  it("refuses a suspended athlete", async () => {
    await assertFails(set(ref(t.as(ATHLETE, claims.suspendedAthlete), sessionPath()), session()));
  });
});
