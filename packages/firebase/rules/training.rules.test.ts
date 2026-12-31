import { describe, it } from "vitest";
import { assertFails, assertSucceeds } from "@firebase/rules-unit-testing";
import { get, ref, remove, set } from "firebase/database";
import { ATHLETE, claims, VISITOR, OTHER_ATHLETE, OTHER_VISITOR, useRulesEnv } from "./helpers";

const t = useRulesEnv();
const DAY = "2026-12-20";

const plan = { startDate: DAY, endDate: "2027-01-31", description: "Spring block", createdAt: 1, updatedAt: 1 };
const workout = { id: "w-1", athleteId: ATHLETE, date: DAY, title: "Easy 5", type: "easy", distanceMetres: 5000, durationSeconds: 1800 };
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

describe("the plan and the workouts are read by the owner, and only by the owner", () => {
  it("lets the owner read their plan and their workouts", async () => {
    await t.seed({ [`plan/${ATHLETE}`]: plan, [`workouts/${ATHLETE}/${DAY}/w-1`]: workout });
    const owner = t.as(ATHLETE, claims.owner);
    await assertSucceeds(get(ref(owner, `plan/${ATHLETE}`)));
    await assertSucceeds(get(ref(owner, `workouts/${ATHLETE}/${DAY}`)));
  });

  it("refuses another owner-claimed account, a signed-in non-owner, and a signed-out visitor", async () => {
    await t.seed({ [`plan/${ATHLETE}`]: plan, [`workouts/${ATHLETE}/${DAY}/w-1`]: workout });
    await assertFails(get(ref(t.as(OTHER_ATHLETE, claims.owner), `plan/${ATHLETE}`)));
    await assertFails(get(ref(t.as(VISITOR, claims.visitor), `plan/${ATHLETE}`)));
    await assertFails(get(ref(t.anon(), `plan/${ATHLETE}`)));
    await assertFails(get(ref(t.as(OTHER_ATHLETE, claims.owner), `workouts/${ATHLETE}/${DAY}`)));
    await assertFails(get(ref(t.as(VISITOR, claims.visitor), `workouts/${ATHLETE}/${DAY}`)));
    await assertFails(get(ref(t.anon(), `workouts/${ATHLETE}/${DAY}`)));
  });

  it("refuses the owner a write to the plan, since only the savePlan callable writes it", async () => {
    const owner = t.as(ATHLETE, claims.owner);
    await assertFails(set(ref(owner, `plan/${ATHLETE}`), plan));
    await t.seed({ [`plan/${ATHLETE}`]: plan });
    await assertFails(remove(ref(owner, `plan/${ATHLETE}`)));
    await assertFails(set(ref(t.as(VISITOR, claims.visitor), `plan/${ATHLETE}`), plan));
  });

  it("refuses every client write to the workouts, since the callable writes them", async () => {
    await assertFails(set(ref(t.as(ATHLETE, claims.owner), `workouts/${ATHLETE}/${DAY}/w-1`), workout));
    await assertFails(set(ref(t.as(VISITOR, claims.visitor), `workouts/${ATHLETE}/${DAY}/w-1`), workout));
  });
});

describe("logs: the owner writes their own manual runs and edits to imports", () => {
  it("lets the owner create, edit, and delete a manual run", async () => {
    const owner = t.as(ATHLETE, claims.owner);
    await assertSucceeds(set(ref(owner, logPath()), run()));
    await assertSucceeds(set(ref(owner, logPath()), run({ distanceMetres: 6000, updatedAt: 2 })));
    await assertSucceeds(set(ref(owner, logPath()), null));
  });

  it("refuses a run written under another athlete's path, or a log whose athleteId is someone else", async () => {
    await assertFails(set(ref(t.as(OTHER_ATHLETE, claims.owner), logPath()), run()));
    await assertFails(set(ref(t.as(ATHLETE, claims.owner), logPath()), run({ athleteId: OTHER_ATHLETE })));
  });

  it("refuses a log whose date field does not match the date in its path", async () => {
    await assertFails(set(ref(t.as(ATHLETE, claims.owner), logPath()), run({ date: "2026-12-21" })));
  });

  it("refuses a date path key that is not a date", async () => {
    await assertFails(set(ref(t.as(ATHLETE, claims.owner), logPath("yesterday")), run({ date: "yesterday" })));
    await assertFails(set(ref(t.as(ATHLETE, claims.owner), logPath("2026-12-20T00")), run()));
  });

  it("enforces the distance, duration, zone and feeling ranges", async () => {
    const owner = t.as(ATHLETE, claims.owner);
    await assertSucceeds(set(ref(owner, logPath()), run({ distanceMetres: 1_000_000 })));
    await assertFails(set(ref(owner, logPath()), run({ distanceMetres: 1_000_001 })));
    await assertFails(set(ref(owner, logPath()), run({ distanceMetres: -1 })));
    await assertFails(set(ref(owner, logPath()), run({ durationSeconds: 0 })));
    await assertFails(set(ref(owner, logPath()), run({ durationSeconds: 1_000_001 })));
    await assertSucceeds(set(ref(owner, logPath()), run({ zone: 5, feeling: 10 })));
    await assertFails(set(ref(owner, logPath()), run({ zone: 6 })));
    await assertFails(set(ref(owner, logPath()), run({ zone: 2.5 })));
    await assertFails(set(ref(owner, logPath()), run({ feeling: 0 })));
    await assertFails(set(ref(owner, logPath()), run({ feeling: 11 })));
  });

  it("refuses a comment over 2000 characters and a log with fields it does not know", async () => {
    const owner = t.as(ATHLETE, claims.owner);
    await assertSucceeds(set(ref(owner, logPath()), run({ comment: "c".repeat(2000) })));
    await assertFails(set(ref(owner, logPath()), run({ comment: "c".repeat(2001) })));
    await assertFails(set(ref(owner, logPath()), run({ isImported: true })));
  });

  it("refuses the owner creating a Garmin log, since functions import activities", async () => {
    await assertFails(set(ref(t.as(ATHLETE, claims.owner), logPath()), run({ source: "garmin", externalId: "123", original: { distanceMetres: 5000, durationSeconds: 1800 } })));
  });

  it("refuses a manual run that carries import fields", async () => {
    await assertFails(set(ref(t.as(ATHLETE, claims.owner), logPath()), run({ externalId: "123" })));
    await assertFails(set(ref(t.as(ATHLETE, claims.owner), logPath()), run({ original: { distanceMetres: 5000, durationSeconds: 1800 } })));
  });

  it("lets the owner edit an imported run when it keeps its original values", async () => {
    const garmin = run({ source: "garmin", externalId: "123", distanceMetres: 5000, original: { distanceMetres: 5000, durationSeconds: 1800 } });
    await t.seed({ [logPath()]: garmin });
    const owner = t.as(ATHLETE, claims.owner);
    await assertSucceeds(set(ref(owner, logPath()), { ...garmin, distanceMetres: 4800, comment: "felt fine", updatedAt: 2 }));
  });

  it("refuses editing an import that drops or changes its original, or changes its source", async () => {
    const garmin = run({ source: "garmin", externalId: "123", original: { distanceMetres: 5000, durationSeconds: 1800 } });
    await t.seed({ [logPath()]: garmin });
    const owner = t.as(ATHLETE, claims.owner);
    const { original: _drop, ...withoutOriginal } = garmin;
    await assertFails(set(ref(owner, logPath()), withoutOriginal));
    await assertFails(set(ref(owner, logPath()), { ...garmin, original: { distanceMetres: 4000, durationSeconds: 1800 } }));
    await assertFails(set(ref(owner, logPath()), { ...garmin, source: "manual" }));
  });

  it("refuses deleting an import, since the owner may not remove a Garmin run", async () => {
    await t.seed({ [logPath()]: run({ source: "garmin", externalId: "123", original: { distanceMetres: 5000, durationSeconds: 1800 } }) });
    await assertFails(remove(ref(t.as(ATHLETE, claims.owner), logPath())));
  });

  it("refuses writes from a non-owner, a suspended account, and a signed-out visitor", async () => {
    await assertFails(set(ref(t.as(VISITOR, claims.visitor), logPath()), run()));
    await assertFails(set(ref(t.as(ATHLETE, claims.visitor), logPath()), run()));
    await assertFails(set(ref(t.anon(), logPath()), run()));
  });
});

describe("logs are read by the owner only", () => {
  it("refuses another owner-claimed account, another athlete, a non-owner, and a signed-out visitor", async () => {
    await t.seed({ ...{}, [logPath()]: run() });
    await assertFails(get(ref(t.as(OTHER_VISITOR, claims.visitor), logPath())));
    await assertFails(get(ref(t.as(OTHER_ATHLETE, claims.owner), logPath())));
    await assertFails(get(ref(t.as(VISITOR, claims.visitor), logPath())));
    await assertFails(get(ref(t.anon(), logPath())));
  });
});
