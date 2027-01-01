import { describe, it } from "vitest";
import { assertFails, assertSucceeds } from "@firebase/rules-unit-testing";
import { get, ref, remove, set } from "firebase/database";
import { ATHLETE, claims, VISITOR, OTHER_ATHLETE, OTHER_VISITOR, useRulesEnv } from "./helpers";

const t = useRulesEnv();
const DAY = "2026-12-20";
const path = (day = DAY, athlete = ATHLETE) => `weights/${athlete}/${day}`;
const record = (overrides: Record<string, unknown> = {}) => ({ kg: 78.4, updatedAt: 1, ...overrides });

describe("weights: the weight on a day", () => {
  it("lets the athlete record, change and clear a day", async () => {
    await assertSucceeds(set(ref(t.as(ATHLETE, claims.athlete), path()), record()));
    await assertSucceeds(get(ref(t.as(ATHLETE, claims.athlete), path())));
    await assertSucceeds(set(ref(t.as(ATHLETE, claims.athlete), path()), record({ kg: 77.9, updatedAt: 2 })));
    await assertSucceeds(remove(ref(t.as(ATHLETE, claims.athlete), path())));
  });

  it("allows the ends of the range, 20 and 300", async () => {
    await assertSucceeds(set(ref(t.as(ATHLETE, claims.athlete), path("2026-12-01")), record({ kg: 20 })));
    await assertSucceeds(set(ref(t.as(ATHLETE, claims.athlete), path("2026-12-02")), record({ kg: 300 })));
  });

  it("refuses a visitor, another athlete, and a signed-out visitor", async () => {
    await t.seed({ [path()]: record() });
    await assertFails(get(ref(t.as(VISITOR, claims.visitor), path())));
    await assertFails(get(ref(t.as(OTHER_VISITOR, claims.visitor), path())));
    await assertFails(get(ref(t.as(OTHER_ATHLETE, claims.athlete), path())));
    await assertFails(get(ref(t.anon(), path())));
  });

  it("refuses another athlete writing to someone else's weights, and a visitor writing to the athlete's", async () => {
    await assertFails(set(ref(t.as(OTHER_ATHLETE, claims.athlete), path()), record()));
    await assertFails(set(ref(t.as(ATHLETE, claims.visitor), path()), record()));
  });

  it("refuses a weight outside 20 to 300 kilograms, or one that is not a number", async () => {
    for (const kg of [0, 19.9, 300.1, -5, "78.4"]) {
      await assertFails(set(ref(t.as(ATHLETE, claims.athlete), path()), record({ kg })));
    }
  });

  it("refuses a record with no weight or no time, an unknown field, and a date that is not a date", async () => {
    await assertFails(set(ref(t.as(ATHLETE, claims.athlete), path()), { updatedAt: 1 }));
    await assertFails(set(ref(t.as(ATHLETE, claims.athlete), path()), { kg: 78.4 }));
    await assertFails(set(ref(t.as(ATHLETE, claims.athlete), path()), record({ note: "after a run" })));
    await assertFails(set(ref(t.as(ATHLETE, claims.athlete), path("yesterday")), record()));
  });
});
