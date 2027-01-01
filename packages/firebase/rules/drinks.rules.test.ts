import { describe, it } from "vitest";
import { assertFails, assertSucceeds } from "@firebase/rules-unit-testing";
import { get, ref, remove, set } from "firebase/database";
import { ATHLETE, claims, VISITOR, OTHER_ATHLETE, OTHER_VISITOR, useRulesEnv } from "./helpers";

const t = useRulesEnv();
const DAY = "2026-12-20";
const path = (day = DAY, athlete = ATHLETE) => `drinks/${athlete}/${day}`;
const record = (overrides: Record<string, unknown> = {}) => ({ count: 3, updatedAt: 1, ...overrides });

describe("drinks: the drinks logged for a day", () => {
  it("lets the athlete log, change and clear a day", async () => {
    await assertSucceeds(set(ref(t.as(ATHLETE, claims.athlete), path()), record()));
    await assertSucceeds(get(ref(t.as(ATHLETE, claims.athlete), path())));
    await assertSucceeds(set(ref(t.as(ATHLETE, claims.athlete), path()), record({ count: 5, updatedAt: 2 })));
    await assertSucceeds(remove(ref(t.as(ATHLETE, claims.athlete), path())));
  });

  it("allows zero, which is a day logged with none", async () => {
    await assertSucceeds(set(ref(t.as(ATHLETE, claims.athlete), path()), record({ count: 0 })));
  });

  it("refuses a visitor, another athlete, and a signed-out visitor", async () => {
    await t.seed({ [path()]: record() });
    await assertFails(get(ref(t.as(VISITOR, claims.visitor), path())));
    await assertFails(get(ref(t.as(OTHER_VISITOR, claims.visitor), path())));
    await assertFails(get(ref(t.as(OTHER_ATHLETE, claims.athlete), path())));
    await assertFails(get(ref(t.anon(), path())));
  });

  it("refuses another athlete writing to someone else's drinks, and a visitor writing to the athlete's", async () => {
    await assertFails(set(ref(t.as(OTHER_ATHLETE, claims.athlete), path()), record()));
    await assertFails(set(ref(t.as(ATHLETE, claims.visitor), path()), record()));
  });

  it("refuses a count outside 0 to 50, or one that is not a whole number", async () => {
    for (const count of [-1, 51, 2.5, "3"]) {
      await assertFails(set(ref(t.as(ATHLETE, claims.athlete), path()), record({ count })));
    }
  });

  it("refuses a record with no count or no time, an unknown field, and a date that is not a date", async () => {
    await assertFails(set(ref(t.as(ATHLETE, claims.athlete), path()), { updatedAt: 1 }));
    await assertFails(set(ref(t.as(ATHLETE, claims.athlete), path()), { count: 3 }));
    await assertFails(set(ref(t.as(ATHLETE, claims.athlete), path()), record({ note: "two pints" })));
    await assertFails(set(ref(t.as(ATHLETE, claims.athlete), path("yesterday")), record()));
  });
});
