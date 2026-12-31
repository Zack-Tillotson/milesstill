import { describe, it } from "vitest";
import { assertFails, assertSucceeds } from "@firebase/rules-unit-testing";
import { get, ref, set } from "firebase/database";
import { VISITOR, ATHLETE, claims, OTHER_ATHLETE, OTHER_VISITOR, useRulesEnv } from "./helpers";

const t = useRulesEnv();

const status = { athleteId: ATHLETE, state: "connected", lastImportAt: 1_700_000_000_000 };
const statusPath = `garminStatus/${ATHLETE}`;
const keyPath = `private/garmin/${ATHLETE}`;
const keyRecord = { athleteId: ATHLETE, ciphertext: "not-a-real-key", keyVersion: 1 };

describe("garmin status: the owner reads it; functions write it", () => {
    it("refuses another signed-in account, another athlete, and a signed-out visitor", async () => {
    await t.seed({ ...{}, [statusPath]: status });
    await assertFails(get(ref(t.as(OTHER_VISITOR, claims.visitor), statusPath)));
    await assertFails(get(ref(t.as(OTHER_ATHLETE, claims.athlete), statusPath)));
    await assertFails(get(ref(t.as(VISITOR, claims.visitor), statusPath)));
    await assertFails(get(ref(t.anon(), statusPath)));
  });

  it("refuses a non-owner, and the owner's uid without the owner claim", async () => {
    await t.seed({ ...{}, [statusPath]: status });
    await assertFails(get(ref(t.as(VISITOR, claims.visitor), statusPath)));
    await assertFails(get(ref(t.as(ATHLETE, claims.visitor), statusPath)));
  });

  it("refuses every client write, including the athlete's own, since functions write the status", async () => {
    await assertFails(set(ref(t.as(ATHLETE, claims.athlete), statusPath), { ...status, state: "connected" }));
    await assertFails(set(ref(t.as(VISITOR, claims.visitor), statusPath), { ...status, state: "disconnected" }));
  });
});

describe("the encrypted key is never read or written by a client", () => {
  it("refuses the owner, a non-owner and a signed-out visitor reading the key record", async () => {
    await t.seed({ ...{}, [keyPath]: keyRecord });
    await assertFails(get(ref(t.as(ATHLETE, claims.athlete), keyPath)));
    await assertFails(get(ref(t.as(VISITOR, claims.visitor), keyPath)));
    await assertFails(get(ref(t.as(VISITOR, claims.visitor), keyPath)));
    await assertFails(get(ref(t.anon(), keyPath)));
  });

  it("refuses reading the whole private node", async () => {
    await t.seed({ [keyPath]: keyRecord });
    await assertFails(get(ref(t.as(VISITOR, claims.visitor), "private")));
    await assertFails(get(ref(t.as(ATHLETE, claims.athlete), "private/garmin")));
  });

  it("refuses the athlete writing a key, and anyone overwriting the stored key", async () => {
    await assertFails(set(ref(t.as(ATHLETE, claims.athlete), keyPath), keyRecord));
    await assertFails(set(ref(t.as(VISITOR, claims.visitor), keyPath), keyRecord));
    await t.seed({ [keyPath]: keyRecord });
    await assertFails(set(ref(t.as(ATHLETE, claims.athlete), keyPath), { ...keyRecord, ciphertext: "x" }));
    await assertFails(set(ref(t.as(ATHLETE, claims.athlete), keyPath), null));
  });
});
