import { describe, it } from "vitest";
import { assertFails, assertSucceeds } from "@firebase/rules-unit-testing";
import { get, ref, remove, set, update } from "firebase/database";
import { ATHLETE, claims, COACH, OTHER_ATHLETE, OTHER_COACH, relationship, useRulesEnv } from "./helpers";

const t = useRulesEnv();

const injury = (overrides: Record<string, unknown> = {}) => ({
  title: "Left calf",
  severity: "noticed",
  status: "open",
  startedOn: "2026-12-18",
  createdAt: 1000,
  updatedAt: 1000,
  ...overrides,
});
const entry = (overrides: Record<string, unknown> = {}) => ({ kind: "reported", severity: "noticed", note: "Tight from the first kilometre.", createdAt: 1000, ...overrides });
const photo = (id: string, uid = ATHLETE, overrides: Record<string, unknown> = {}) => ({
  id,
  path: `photos/${uid}/${id}`,
  contentType: "image/jpeg",
  bytes: 120_000,
  width: 800,
  height: 600,
  ...overrides,
});
/** Photos as a record stores them: a map by slot, "0" to "3". */
const slots = (...photos: Record<string, unknown>[]) => Object.fromEntries(photos.map((p, i) => [String(i), p]));

const injuryAt = (id = "i1", athlete = ATHLETE) => `injuries/${athlete}/${id}`;
const updateAt = (injuryId = "i1", updateId = "u1", athlete = ATHLETE) => `injuryUpdates/${athlete}/${injuryId}/${updateId}`;
const owner = () => t.as(ATHLETE, claims.athlete);

/** Reports an injury as the rules expect it written: the record and its first update, in one update. */
const report = (injuryOverrides: Record<string, unknown> = {}, entryOverrides: Record<string, unknown> = {}) => ({
  [injuryAt()]: injury(injuryOverrides),
  [updateAt()]: entry(entryOverrides),
});

describe("injuries: the athlete reports them", () => {
  it("lets the athlete report an injury with its first update, in one write", async () => {
    await assertSucceeds(update(ref(owner()), report()));
  });

  it("lets the athlete read their own injuries and history", async () => {
    await t.seed(report());
    await assertSucceeds(get(ref(owner(), injuryAt())));
    await assertSucceeds(get(ref(owner(), updateAt())));
  });

  it("lets the athlete's active coach read them, and never write", async () => {
    await t.seed({ ...relationship(COACH, ATHLETE), ...report() });
    const coach = t.as(COACH, claims.coach);
    await assertSucceeds(get(ref(coach, `injuries/${ATHLETE}`)));
    await assertSucceeds(get(ref(coach, `injuryUpdates/${ATHLETE}/i1`)));
    await assertFails(set(ref(coach, `${injuryAt()}/severity`), "managing"));
    await assertFails(set(ref(coach, updateAt("i1", "u2")), entry({ kind: "update" })));
  });

  it("refuses a coach whose relationship has ended, another coach, another athlete and a signed-out visitor", async () => {
    await t.seed({ ...relationship(COACH, ATHLETE, "ended"), ...report() });
    await assertFails(get(ref(t.as(COACH, claims.coach), injuryAt())));
    await assertFails(get(ref(t.as(OTHER_COACH, claims.coach), injuryAt())));
    await assertFails(get(ref(t.as(OTHER_ATHLETE, claims.athlete), injuryAt())));
    await assertFails(get(ref(t.anon(), injuryAt())));
    await assertFails(get(ref(t.as(OTHER_COACH, claims.coach), updateAt())));
  });

  it("refuses another athlete writing, a suspended athlete, and an account with no status", async () => {
    await assertFails(update(ref(t.as(OTHER_ATHLETE, claims.athlete)), report()));
    await assertFails(update(ref(t.as(ATHLETE, claims.suspendedAthlete)), report()));
    await assertFails(update(ref(t.as(ATHLETE, claims.noStatusAthlete)), report()));
  });

  it("refuses a title that is empty or over 80 characters, a severity that is not one of the three, and a start day that is not a date", async () => {
    for (const bad of [{ title: "" }, { title: "x".repeat(81) }, { title: 5 }, { severity: "bad" }, { severity: "severe" }, { startedOn: "yesterday" }, { status: "gone" }]) {
      await assertFails(update(ref(owner()), report(bad)));
    }
  });

  it("refuses a record with a part missing or an extra part", async () => {
    const { title: _title, ...missing } = injury();
    await assertFails(update(ref(owner()), { [injuryAt()]: missing, [updateAt()]: entry() }));
    await assertFails(update(ref(owner()), report({ athleteId: ATHLETE })));
  });

  it("never lets an injury be deleted, even by its athlete", async () => {
    await t.seed(report());
    await assertFails(remove(ref(owner(), injuryAt())));
  });
});

describe("injuries: updates and healing", () => {
  const next = (severity: string, trend: string, at = 2000) => ({
    [`${injuryAt()}/severity`]: severity,
    [`${injuryAt()}/trend`]: trend,
    [`${injuryAt()}/updatedAt`]: at,
    [updateAt("i1", "u2")]: entry({ kind: "update", severity, createdAt: at, note: "Worse after Thursday." }),
  });

  it("lets the athlete add an update to an open injury, and move its severity", async () => {
    await t.seed(report());
    await assertSucceeds(update(ref(owner()), next("needs-attention", "worse")));
  });

  it("lets the athlete heal an open injury, with a last entry", async () => {
    await t.seed(report());
    await assertSucceeds(
      update(ref(owner()), {
        [`${injuryAt()}/status`]: "healed",
        [`${injuryAt()}/healedAt`]: 3000,
        [`${injuryAt()}/updatedAt`]: 3000,
        [updateAt("i1", "u3")]: entry({ kind: "healed", createdAt: 3000, note: "All gone." }),
      }),
    );
  });

  it("refuses to heal without saying when", async () => {
    await t.seed(report());
    await assertFails(update(ref(owner()), { [`${injuryAt()}/status`]: "healed", [`${injuryAt()}/updatedAt`]: 3000 }));
  });

  it("makes a healed injury final: it takes no change and no new entry", async () => {
    await t.seed({ [injuryAt()]: injury({ status: "healed", healedAt: 3000 }), [updateAt()]: entry() });
    await assertFails(set(ref(owner(), `${injuryAt()}/severity`), "managing"));
    await assertFails(set(ref(owner(), `${injuryAt()}/status`), "open"));
    await assertFails(set(ref(owner(), updateAt("i1", "u9")), entry({ kind: "update", createdAt: 4000 })));
  });

  it("does not let the day it started or when it was reported change", async () => {
    await t.seed(report());
    await assertFails(set(ref(owner(), `${injuryAt()}/startedOn`), "2026-12-01"));
    await assertFails(set(ref(owner(), `${injuryAt()}/createdAt`), 5));
  });

  it("refuses a trend that is not better, same or worse", async () => {
    await t.seed(report());
    await assertFails(set(ref(owner(), `${injuryAt()}/trend`), "sideways"));
  });
});

describe("injuryUpdates: the history is written once", () => {
  it("lets the first entry be written only when the injury is new, and the others only when it is open", async () => {
    // A first entry for an injury that already exists is refused.
    await t.seed(report());
    await assertFails(set(ref(owner(), updateAt("i1", "u2")), entry({ kind: "reported", createdAt: 2000 })));
    // An update for an injury that does not exist is refused.
    await assertFails(set(ref(owner(), updateAt("nope", "u1")), entry({ kind: "update" })));
  });

  it("never lets an entry be changed or removed", async () => {
    await t.seed(report());
    await assertFails(set(ref(owner(), updateAt()), entry({ note: "Edited." })));
    await assertFails(set(ref(owner(), `${updateAt()}/note`), "Edited."));
    await assertFails(remove(ref(owner(), updateAt())));
  });

  it("limits the note, and needs a kind, a severity and a time", async () => {
    for (const bad of [{ note: "" }, { note: "x".repeat(2001) }, { note: 5 }, { kind: "edited" }, { severity: "bad" }, { createdAt: "now" }]) {
      await assertFails(update(ref(owner()), report({}, bad)));
    }
    await assertSucceeds(update(ref(owner()), report({}, { note: "x".repeat(2000) })));
  });

  it("refuses a field it does not know", async () => {
    await assertFails(update(ref(owner()), report({}, { injuryId: "i1" })));
  });
});

describe("injuryUpdates: photos", () => {
  it("lets an entry carry up to four photos, and refuses a fifth", async () => {
    const four = slots(photo("a"), photo("b"), photo("c"), photo("d"));
    await assertSucceeds(update(ref(owner()), report({}, { attachments: four })));
    await assertFails(update(ref(owner()), { [injuryAt("i2")]: injury(), [updateAt("i2", "u1")]: entry({ attachments: { ...four, "4": photo("e") } }) }));
  });

  it("refuses a photo that is not in the athlete's own folder", async () => {
    await assertFails(update(ref(owner()), report({}, { attachments: slots(photo("p1", OTHER_ATHLETE)) })));
  });

  it("lets the coach read the photos' descriptions", async () => {
    await t.seed({ ...relationship(COACH, ATHLETE), ...report({}, { attachments: slots(photo("p1")) }) });
    await assertSucceeds(get(ref(t.as(COACH, claims.coach), `${updateAt()}/attachments`)));
  });
});
