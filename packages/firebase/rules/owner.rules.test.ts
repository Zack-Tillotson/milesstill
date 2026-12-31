import { describe, it } from "vitest";
import { assertFails, assertSucceeds } from "@firebase/rules-unit-testing";
import { get, ref, set } from "firebase/database";
import { ATHLETE, OTHER_ATHLETE, VISITOR, claims, useRulesEnv } from "./helpers";

const t = useRulesEnv();

// The one account that may use the site holds the `owner` claim (ADR-026). Everyone else who signs in is refused, whatever
// else their token says.
const staleRoles = { roles: { athlete: true, coach: true, admin: true }, status: "active" };

const reflection = { feeling: 7, comment: "Legs felt good.", updatedAt: 1_700_000_000_000 };
const log = (id = "l1") => ({
  id,
  athleteId: ATHLETE,
  date: "2026-12-20",
  source: "manual",
  distanceMetres: 8000,
  durationSeconds: 2700,
  createdAt: 1,
  updatedAt: 1,
});

describe("owner: the account with the owner claim reads and writes its own data", () => {
  it("lets the owner write and read their own run and day note", async () => {
    const owner = t.as(ATHLETE, claims.owner);
    await assertSucceeds(set(ref(owner, `logs/${ATHLETE}/2026-12-20/l1`), log()));
    await assertSucceeds(get(ref(owner, `logs/${ATHLETE}/2026-12-20/l1`)));
    await assertSucceeds(set(ref(owner, `reflections/${ATHLETE}/2026-12-20`), reflection));
    await assertSucceeds(get(ref(owner, `reflections/${ATHLETE}/2026-12-20`)));
  });

  it("refuses the owner reading or writing another uid's data", async () => {
    await t.seed({ [`logs/${OTHER_ATHLETE}/2026-12-20/l1`]: { ...log(), athleteId: OTHER_ATHLETE } });
    const owner = t.as(ATHLETE, claims.owner);
    await assertFails(get(ref(owner, `logs/${OTHER_ATHLETE}/2026-12-20/l1`)));
    await assertFails(set(ref(owner, `reflections/${OTHER_ATHLETE}/2026-12-20`), reflection));
  });
});

describe("owner: a signed-in account that is not the owner is refused", () => {
  it("refuses reading the owner's data, and writing it", async () => {
    await t.seed({ [`logs/${ATHLETE}/2026-12-20/l1`]: log(), [`reflections/${ATHLETE}/2026-12-20`]: reflection });
    const visitor = t.as(VISITOR, claims.visitor);
    await assertFails(get(ref(visitor, `logs/${ATHLETE}/2026-12-20/l1`)));
    await assertFails(get(ref(visitor, `reflections/${ATHLETE}/2026-12-20`)));
    await assertFails(set(ref(visitor, `reflections/${ATHLETE}/2026-12-20`), reflection));
  });

  it("refuses an account that still holds the old role claims but not the owner claim", async () => {
    await t.seed({ [`logs/${ATHLETE}/2026-12-20/l1`]: log() });
    const old = t.as(ATHLETE, staleRoles as never);
    await assertFails(get(ref(old, `logs/${ATHLETE}/2026-12-20/l1`)));
    await assertFails(set(ref(old, `reflections/${ATHLETE}/2026-12-20`), reflection));
  });

  it("refuses a signed-out visitor", async () => {
    await t.seed({ [`logs/${ATHLETE}/2026-12-20/l1`]: log() });
    await assertFails(get(ref(t.anon(), `logs/${ATHLETE}/2026-12-20/l1`)));
  });
});

describe("owner: what no client may touch", () => {
  it("refuses the owner writing the plan and workouts, which only functions write", async () => {
    const owner = t.as(ATHLETE, claims.owner);
    await assertFails(set(ref(owner, `plan/${ATHLETE}`), { startDate: "2026-12-20", endDate: "2027-01-31", createdAt: 1, updatedAt: 1 }));
    await assertFails(set(ref(owner, `workouts/${ATHLETE}/2026-12-21/w1`), { id: "w1" }));
  });

  it("refuses everyone reading race links and the private secrets", async () => {
    await t.seed({ "raceLinks/link1": { athleteId: ATHLETE }, [`private/garmin/${ATHLETE}`]: { key: "secret" } });
    const owner = t.as(ATHLETE, claims.owner);
    await assertFails(get(ref(owner, "raceLinks/link1")));
    await assertFails(get(ref(owner, `private/garmin/${ATHLETE}`)));
  });
});
