import { describe, it } from "vitest";
import { assertFails, assertSucceeds } from "@firebase/rules-unit-testing";
import { get, ref, remove, set } from "firebase/database";
import { ATHLETE, claims, COACH, OTHER_ATHLETE, OTHER_COACH, relationship, useRulesEnv } from "./helpers";

const t = useRulesEnv();
const DAY = "2026-12-20";

const plan = { id: "plan-1", athleteId: ATHLETE, coachId: COACH, name: "Spring block", startDate: DAY, endDate: "2027-01-31", createdAt: 1, updatedAt: 1 };
const workout = { id: "w-1", planId: "plan-1", athleteId: ATHLETE, date: DAY, title: "Easy 5", type: "easy", distanceMetres: 5000, durationSeconds: 1800 };
const run = (overrides: Record<string, unknown> = {}) => ({
  id: "log-1",
  athleteId: ATHLETE,
  date: DAY,
  source: "manual",
  distanceMetres: 5000,
  durationSeconds: 1800,
  createdAt: 1,
  updatedAt: 1,
  ...overrides,
});
const logPath = (day = DAY, id = "log-1", athlete = ATHLETE) => `logs/${athlete}/${day}/${id}`;

describe("plans and workouts are read by the athlete and their active coach", () => {
  it("lets the athlete and their active coach read the plan and its workouts", async () => {
    await t.seed({ ...relationship(COACH, ATHLETE), [`plans/${ATHLETE}/plan-1`]: plan, [`workouts/${ATHLETE}/${DAY}/w-1`]: workout });
    await assertSucceeds(get(ref(t.as(ATHLETE, claims.athlete), `plans/${ATHLETE}/plan-1`)));
    await assertSucceeds(get(ref(t.as(COACH, claims.coach), `plans/${ATHLETE}/plan-1`)));
    await assertSucceeds(get(ref(t.as(ATHLETE, claims.athlete), `workouts/${ATHLETE}/${DAY}/w-1`)));
    await assertSucceeds(get(ref(t.as(COACH, claims.coach), `workouts/${ATHLETE}/${DAY}`)));
  });

  it("refuses a different coach, a different athlete, and a signed-out visitor", async () => {
    await t.seed({ ...relationship(COACH, ATHLETE), [`plans/${ATHLETE}/plan-1`]: plan, [`workouts/${ATHLETE}/${DAY}/w-1`]: workout });
    await assertFails(get(ref(t.as(OTHER_COACH, claims.coach), `plans/${ATHLETE}/plan-1`)));
    await assertFails(get(ref(t.as(OTHER_ATHLETE, claims.athlete), `workouts/${ATHLETE}/${DAY}`)));
    await assertFails(get(ref(t.anon(), `plans/${ATHLETE}/plan-1`)));
  });

  it("refuses a coach whose relationship with the athlete has ended", async () => {
    await t.seed({ ...relationship(COACH, ATHLETE, "ended"), [`plans/${ATHLETE}/plan-1`]: plan });
    await assertFails(get(ref(t.as(COACH, claims.coach), `plans/${ATHLETE}/plan-1`)));
  });

  it("refuses an account with no status claim, even when it holds the athlete role", async () => {
    await t.seed({ ...relationship(COACH, ATHLETE), [`plans/${ATHLETE}/plan-1`]: plan });
    await assertFails(get(ref(t.as(ATHLETE, claims.noStatusAthlete), `plans/${ATHLETE}/plan-1`)));
    await assertFails(set(ref(t.as(ATHLETE, claims.noStatusAthlete), logPath()), run()));
  });

  it("refuses a suspended athlete or coach", async () => {
    await t.seed({ ...relationship(COACH, ATHLETE), [`plans/${ATHLETE}/plan-1`]: plan });
    await assertFails(get(ref(t.as(ATHLETE, claims.suspendedAthlete), `plans/${ATHLETE}/plan-1`)));
    await assertFails(get(ref(t.as(COACH, claims.suspendedCoach), `plans/${ATHLETE}/plan-1`)));
  });

  it("refuses every client write to plans and workouts, since functions assign plans", async () => {
    await assertFails(set(ref(t.as(COACH, claims.coach), `plans/${ATHLETE}/plan-1`), plan));
    await assertFails(set(ref(t.as(ATHLETE, claims.athlete), `plans/${ATHLETE}/plan-1`), plan));
    await assertFails(set(ref(t.as(COACH, claims.coach), `workouts/${ATHLETE}/${DAY}/w-1`), workout));
  });
});

describe("plan drafts are visible to their coach only", () => {
  const draft = { plan, workouts: { "w-1": workout } };

  it("lets the coach read their own draft", async () => {
    await t.seed({ [`planDrafts/${COACH}/plan-1`]: draft });
    await assertSucceeds(get(ref(t.as(COACH, claims.coach), `planDrafts/${COACH}/plan-1`)));
  });

  it("refuses the athlete, a different coach, a suspended coach, and a signed-out visitor", async () => {
    await t.seed({ ...relationship(COACH, ATHLETE), [`planDrafts/${COACH}/plan-1`]: draft });
    await assertFails(get(ref(t.as(ATHLETE, claims.athlete), `planDrafts/${COACH}/plan-1`)));
    await assertFails(get(ref(t.as(OTHER_COACH, claims.coach), `planDrafts/${COACH}/plan-1`)));
    await assertFails(get(ref(t.as(COACH, claims.suspendedCoach), `planDrafts/${COACH}/plan-1`)));
    await assertFails(get(ref(t.anon(), `planDrafts/${COACH}/plan-1`)));
  });

  it("refuses every client write, since functions save drafts (savePlan)", async () => {
    await assertFails(set(ref(t.as(COACH, claims.coach), `planDrafts/${COACH}/plan-1`), draft));
    await t.seed({ [`planDrafts/${COACH}/plan-1`]: draft });
    await assertFails(set(ref(t.as(COACH, claims.coach), `planDrafts/${COACH}/plan-1`), null));
  });
});

describe("logs: the athlete writes their own manual runs and edits to imports", () => {
  it("lets the athlete create, edit, and delete a manual run", async () => {
    const athlete = t.as(ATHLETE, claims.athlete);
    await assertSucceeds(set(ref(athlete, logPath()), run()));
    await assertSucceeds(set(ref(athlete, logPath()), run({ distanceMetres: 6000, updatedAt: 2 })));
    await assertSucceeds(set(ref(athlete, logPath()), null));
  });

  it("refuses a run written under another athlete's path, or a log whose athleteId is someone else", async () => {
    await assertFails(set(ref(t.as(OTHER_ATHLETE, claims.athlete), logPath()), run()));
    await assertFails(set(ref(t.as(ATHLETE, claims.athlete), logPath()), run({ athleteId: OTHER_ATHLETE })));
  });

  it("refuses a log whose date field does not match the date in its path", async () => {
    await assertFails(set(ref(t.as(ATHLETE, claims.athlete), logPath()), run({ date: "2026-12-21" })));
  });

  it("refuses a date path key that is not a date", async () => {
    await assertFails(set(ref(t.as(ATHLETE, claims.athlete), logPath("yesterday")), run({ date: "yesterday" })));
    await assertFails(set(ref(t.as(ATHLETE, claims.athlete), logPath("2026-12-20T00")), run()));
  });

  it("enforces the distance, duration, zone and feeling ranges", async () => {
    const athlete = t.as(ATHLETE, claims.athlete);
    await assertSucceeds(set(ref(athlete, logPath()), run({ distanceMetres: 1_000_000 })));
    await assertFails(set(ref(athlete, logPath()), run({ distanceMetres: 1_000_001 })));
    await assertFails(set(ref(athlete, logPath()), run({ distanceMetres: -1 })));
    await assertFails(set(ref(athlete, logPath()), run({ durationSeconds: 0 })));
    await assertFails(set(ref(athlete, logPath()), run({ durationSeconds: 1_000_001 })));
    await assertSucceeds(set(ref(athlete, logPath()), run({ zone: 5, feeling: 10 })));
    await assertFails(set(ref(athlete, logPath()), run({ zone: 6 })));
    await assertFails(set(ref(athlete, logPath()), run({ zone: 2.5 })));
    await assertFails(set(ref(athlete, logPath()), run({ feeling: 0 })));
    await assertFails(set(ref(athlete, logPath()), run({ feeling: 11 })));
  });

  it("refuses a comment over 2000 characters and a log with fields it does not know", async () => {
    const athlete = t.as(ATHLETE, claims.athlete);
    await assertSucceeds(set(ref(athlete, logPath()), run({ comment: "c".repeat(2000) })));
    await assertFails(set(ref(athlete, logPath()), run({ comment: "c".repeat(2001) })));
    await assertFails(set(ref(athlete, logPath()), run({ isImported: true })));
  });

  it("refuses the athlete creating a Garmin log, since functions import activities", async () => {
    await assertFails(set(ref(t.as(ATHLETE, claims.athlete), logPath()), run({ source: "garmin", externalId: "123", original: { distanceMetres: 5000, durationSeconds: 1800 } })));
  });

  it("refuses a manual run that carries import fields", async () => {
    await assertFails(set(ref(t.as(ATHLETE, claims.athlete), logPath()), run({ externalId: "123" })));
    await assertFails(set(ref(t.as(ATHLETE, claims.athlete), logPath()), run({ original: { distanceMetres: 5000, durationSeconds: 1800 } })));
  });

  it("lets the athlete edit an imported run when it keeps its original values", async () => {
    const garmin = run({ source: "garmin", externalId: "123", distanceMetres: 5000, original: { distanceMetres: 5000, durationSeconds: 1800 } });
    await t.seed({ [logPath()]: garmin });
    const athlete = t.as(ATHLETE, claims.athlete);
    await assertSucceeds(set(ref(athlete, logPath()), { ...garmin, distanceMetres: 4800, comment: "felt fine", updatedAt: 2 }));
  });

  it("refuses editing an import that drops or changes its original, or changes its source", async () => {
    const garmin = run({ source: "garmin", externalId: "123", original: { distanceMetres: 5000, durationSeconds: 1800 } });
    await t.seed({ [logPath()]: garmin });
    const athlete = t.as(ATHLETE, claims.athlete);
    const { original: _drop, ...withoutOriginal } = garmin;
    await assertFails(set(ref(athlete, logPath()), withoutOriginal));
    await assertFails(set(ref(athlete, logPath()), { ...garmin, original: { distanceMetres: 4000, durationSeconds: 1800 } }));
    await assertFails(set(ref(athlete, logPath()), { ...garmin, source: "manual" }));
  });

  it("refuses deleting an import, since the athlete may not remove a Garmin run", async () => {
    await t.seed({ [logPath()]: run({ source: "garmin", externalId: "123", original: { distanceMetres: 5000, durationSeconds: 1800 } }) });
    await assertFails(remove(ref(t.as(ATHLETE, claims.athlete), logPath())));
  });

  it("refuses writes from a coach, a suspended athlete, and a signed-out visitor", async () => {
    await assertFails(set(ref(t.as(COACH, claims.coach), logPath()), run()));
    await assertFails(set(ref(t.as(ATHLETE, claims.suspendedAthlete), logPath()), run()));
    await assertFails(set(ref(t.anon(), logPath()), run()));
  });
});

describe("logs are read by the athlete and their active coach", () => {
  it("lets the athlete and their active coach read the run", async () => {
    await t.seed({ ...relationship(COACH, ATHLETE), [logPath()]: run() });
    await assertSucceeds(get(ref(t.as(ATHLETE, claims.athlete), logPath())));
    await assertSucceeds(get(ref(t.as(COACH, claims.coach), logPath())));
  });

  it("refuses a different coach, a different athlete, a suspended coach, and a signed-out visitor", async () => {
    await t.seed({ ...relationship(COACH, ATHLETE), [logPath()]: run() });
    await assertFails(get(ref(t.as(OTHER_COACH, claims.coach), logPath())));
    await assertFails(get(ref(t.as(OTHER_ATHLETE, claims.athlete), logPath())));
    await assertFails(get(ref(t.as(COACH, claims.suspendedCoach), logPath())));
    await assertFails(get(ref(t.anon(), logPath())));
  });
});
