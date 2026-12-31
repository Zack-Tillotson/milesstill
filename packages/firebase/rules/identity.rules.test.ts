import { describe, it } from "vitest";
import { assertFails, assertSucceeds } from "@firebase/rules-unit-testing";
import { get, ref, set } from "firebase/database";
import { ATHLETE, OTHER_ATHLETE, VISITOR, claims, useRulesEnv } from "./helpers";

const t = useRulesEnv();

describe("preferences: the owner chooses their own unit (D-120)", () => {
  const prefs = `users/${ATHLETE}/preferences`;

  it("lets the owner choose miles or kilometers", async () => {
    const owner = t.as(ATHLETE, claims.athlete);
    await assertSucceeds(set(ref(owner, prefs), { units: "mi" }));
    await assertSucceeds(set(ref(owner, prefs), { units: "km" }));
  });

  it("refuses any other unit, or extra fields", async () => {
    const owner = t.as(ATHLETE, claims.athlete);
    await assertFails(set(ref(owner, prefs), { units: "furlongs" }));
    await assertFails(set(ref(owner, prefs), { units: "mi", theme: "dark" }));
  });

  it("refuses everyone else reading or writing the owner's unit", async () => {
    await t.seed({ [prefs]: { units: "mi" } });
    await assertFails(get(ref(t.as(OTHER_ATHLETE, claims.athlete), prefs)));
    await assertFails(get(ref(t.as(VISITOR, claims.visitor), prefs)));
    await assertFails(set(ref(t.as(VISITOR, claims.visitor), prefs), { units: "km" }));
    await assertFails(get(ref(t.anon(), prefs)));
  });
});
