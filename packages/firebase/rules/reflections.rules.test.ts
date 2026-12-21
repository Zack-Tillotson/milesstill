import { describe, it } from "vitest";
import { assertFails, assertSucceeds } from "@firebase/rules-unit-testing";
import { get, ref, remove, set } from "firebase/database";
import { ATHLETE, claims, COACH, OTHER_ATHLETE, OTHER_COACH, relationship, useRulesEnv } from "./helpers";

const t = useRulesEnv();
const DAY = "2026-12-20";
const path = (day = DAY, athlete = ATHLETE) => `reflections/${athlete}/${day}`;
const notes = (overrides: Record<string, unknown> = {}) => ({ feeling: 6, comment: "Legs felt heavy.", updatedAt: 1, ...overrides });

describe("reflections: the athlete's notes on a day's run", () => {
  it("lets the athlete write and read their own notes", async () => {
    await assertSucceeds(set(ref(t.as(ATHLETE, claims.athlete), path()), notes()));
    await assertSucceeds(get(ref(t.as(ATHLETE, claims.athlete), path())));
  });

  it("allows a feeling alone, or a comment alone", async () => {
    await assertSucceeds(set(ref(t.as(ATHLETE, claims.athlete), path()), { feeling: 4, updatedAt: 1 }));
    await assertSucceeds(set(ref(t.as(ATHLETE, claims.athlete), path("2026-12-21")), { comment: "Rain all the way.", updatedAt: 1 }));
  });

  it("lets the athlete change and clear their notes", async () => {
    await t.seed({ [path()]: notes() });
    await assertSucceeds(set(ref(t.as(ATHLETE, claims.athlete), path()), notes({ feeling: 8, updatedAt: 2 })));
    await assertSucceeds(remove(ref(t.as(ATHLETE, claims.athlete), path())));
  });

  it("lets the athlete's active coach read the notes, and never write them", async () => {
    await t.seed({ ...relationship(COACH, ATHLETE), [path()]: notes() });
    await assertSucceeds(get(ref(t.as(COACH, claims.coach), path())));
    await assertFails(set(ref(t.as(COACH, claims.coach), path()), notes({ comment: "Edited by the coach." })));
  });

  it("refuses a coach whose relationship has ended, a different coach, a different athlete, and a signed-out visitor", async () => {
    await t.seed({ ...relationship(COACH, ATHLETE, "ended"), [path()]: notes() });
    await assertFails(get(ref(t.as(COACH, claims.coach), path())));
    await assertFails(get(ref(t.as(OTHER_COACH, claims.coach), path())));
    await assertFails(get(ref(t.as(OTHER_ATHLETE, claims.athlete), path())));
    await assertFails(get(ref(t.anon(), path())));
  });

  it("refuses another athlete writing to someone else's notes", async () => {
    await assertFails(set(ref(t.as(OTHER_ATHLETE, claims.athlete), path()), notes()));
  });

  it("refuses a suspended athlete, and an account with no status", async () => {
    await assertFails(set(ref(t.as(ATHLETE, claims.suspendedAthlete), path()), notes()));
    await assertFails(set(ref(t.as(ATHLETE, claims.noStatusAthlete), path()), notes()));
  });

  it("refuses a feeling outside 1 to 10, or one that is not a whole number", async () => {
    for (const feeling of [0, 11, 5.5, "6"]) {
      await assertFails(set(ref(t.as(ATHLETE, claims.athlete), path()), notes({ feeling })));
    }
  });

  it("refuses a comment that is empty, not text, or over 2000 characters", async () => {
    await assertFails(set(ref(t.as(ATHLETE, claims.athlete), path()), notes({ comment: "" })));
    await assertFails(set(ref(t.as(ATHLETE, claims.athlete), path()), notes({ comment: 5 })));
    await assertFails(set(ref(t.as(ATHLETE, claims.athlete), path()), notes({ comment: "x".repeat(2001) })));
    await assertSucceeds(set(ref(t.as(ATHLETE, claims.athlete), path()), notes({ comment: "x".repeat(2000) })));
  });

  it("refuses a record with neither a feeling nor a comment, an unknown field, and a date that is not a date", async () => {
    await assertFails(set(ref(t.as(ATHLETE, claims.athlete), path()), { updatedAt: 1 }));
    await assertFails(set(ref(t.as(ATHLETE, claims.athlete), path()), notes({ mood: "tired" })));
    await assertFails(set(ref(t.as(ATHLETE, claims.athlete), path("yesterday")), notes()));
  });
});
