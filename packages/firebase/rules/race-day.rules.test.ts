import { describe, it } from "vitest";
import { assertFails, assertSucceeds } from "@firebase/rules-unit-testing";
import { get, ref, remove, set, update } from "firebase/database";
import { VISITOR, ATHLETE, claims, OTHER_ATHLETE, OTHER_VISITOR, useRulesEnv } from "./helpers";

const t = useRulesEnv();

const LINK = "11111111-1111-4111-8111-111111111111";
const race = {
  name: "City 10K",
  date: "2027-03-14",
  notes: "Start slow",
  linkId: LINK,
  shareFields: { notes: true, checkIns: true },
  commentsEnabled: true,
  active: true,
  deactivatesAt: 1_776_000_000_000,
  createdAt: 1,
  updatedAt: 1,
};
const racePath = (uid = ATHLETE) => `race/${uid}`;
const checkIn = (overrides: Record<string, unknown> = {}) => ({ id: "ci-1", time: 1_700_000_000_000, note: "Mile 3", source: "manual", ...overrides });
const checkInPath = (id = "ci-1", uid = ATHLETE) => `race/${uid}/checkIns/${id}`;
const comment = { id: "rc-1", authorName: "Pat", text: "Go Sam!", status: "visible", createdAt: 1 };
const commentPath = (id = "rc-1", uid = ATHLETE) => `raceComments/${uid}/${id}`;

describe("the owner reads their race; functions write it", () => {
  it("lets the owner read their own race, and no one else", async () => {
    await t.seed({ [racePath()]: race });
    await assertSucceeds(get(ref(t.as(ATHLETE, claims.athlete), racePath())));
    await assertFails(get(ref(t.as(OTHER_ATHLETE, claims.athlete), racePath())));
    await assertFails(get(ref(t.as(VISITOR, claims.visitor), racePath())));
    await assertFails(get(ref(t.as(OTHER_VISITOR, claims.visitor), racePath())));
    await assertFails(get(ref(t.anon(), racePath())));
  });

  it("refuses the owner writing the race record, since saveRaceEvent and setCommenting write it", async () => {
    await assertFails(set(ref(t.as(ATHLETE, claims.athlete), racePath()), race));
    await t.seed({ [racePath()]: race });
    await assertFails(set(ref(t.as(ATHLETE, claims.athlete), `${racePath()}/commentsEnabled`), false));
    await assertFails(update(ref(t.as(ATHLETE, claims.athlete), racePath()), { name: "Renamed" }));
    await assertFails(remove(ref(t.as(ATHLETE, claims.athlete), racePath())));
  });

  it("refuses a read of the race root, so no one lists every owner's race", async () => {
    await t.seed({ [racePath()]: race });
    await assertFails(get(ref(t.as(ATHLETE, claims.athlete), "race")));
  });
});

describe("check-ins: the owner adds manual check-ins to their own race", () => {
  it("lets the owner add a manual check-in, with a position, once the race exists", async () => {
    await t.seed({ [racePath()]: race });
    await assertSucceeds(set(ref(t.as(ATHLETE, claims.athlete), checkInPath()), checkIn({ position: { lat: 51.5, lng: -0.12 } })));
  });

  it("refuses a check-in when there is no race to hang it on", async () => {
    await assertFails(set(ref(t.as(ATHLETE, claims.athlete), checkInPath()), checkIn()));
  });

  it("refuses a check-in that is not manual, or has no source", async () => {
    await t.seed({ [racePath()]: race });
    const owner = t.as(ATHLETE, claims.athlete);
    await assertFails(set(ref(owner, checkInPath()), checkIn({ source: "live" })));
    const { source: _omit, ...noSource } = checkIn();
    await assertFails(set(ref(owner, checkInPath()), noSource));
  });

  it("lets the owner add a place in their own words, up to 80 characters, as the app does", async () => {
    await t.seed({ [racePath()]: race });
    const owner = t.as(ATHLETE, claims.athlete);
    await assertSucceeds(set(ref(owner, checkInPath("ci-1")), checkIn({ place: "Mile 18" })));
    await assertSucceeds(set(ref(owner, checkInPath("ci-2")), checkIn({ id: "ci-2", place: "p".repeat(80) })));
    await assertFails(set(ref(owner, checkInPath("ci-3")), checkIn({ id: "ci-3", place: "p".repeat(81) })));
    await assertFails(set(ref(owner, checkInPath("ci-4")), checkIn({ id: "ci-4", place: 18 })));
  });

  it("refuses a note over 280 characters, and a position out of range", async () => {
    await t.seed({ [racePath()]: race });
    const owner = t.as(ATHLETE, claims.athlete);
    await assertSucceeds(set(ref(owner, checkInPath("ci-1")), checkIn({ note: "n".repeat(280) })));
    await assertFails(set(ref(owner, checkInPath("ci-2")), checkIn({ note: "n".repeat(281) })));
    await assertFails(set(ref(owner, checkInPath("ci-3")), checkIn({ position: { lat: 91, lng: 0 } })));
    await assertFails(set(ref(owner, checkInPath("ci-4")), checkIn({ position: { lat: 0, lng: 181 } })));
  });

  it("refuses a check-in on another owner's race, and a visitor's", async () => {
    await t.seed({ [racePath(OTHER_ATHLETE)]: race });
    await assertFails(set(ref(t.as(ATHLETE, claims.athlete), checkInPath("ci-1", OTHER_ATHLETE)), checkIn()));
    await assertFails(set(ref(t.as(VISITOR, claims.visitor), checkInPath()), checkIn()));
    await assertFails(set(ref(t.anon(), checkInPath()), checkIn()));
  });

  it("lets the owner read their own check-ins", async () => {
    await t.seed({ [racePath()]: { ...race, checkIns: { "ci-1": checkIn() } } });
    await assertSucceeds(get(ref(t.as(ATHLETE, claims.athlete), `race/${ATHLETE}/checkIns`)));
    await assertFails(get(ref(t.as(OTHER_ATHLETE, claims.athlete), `race/${ATHLETE}/checkIns`)));
  });
});

describe("raceComments: the owner reads comments on their race; functions post and hide them", () => {
  it("lets the owner read comments on their own race, and no one else", async () => {
    await t.seed({ [racePath()]: race, [commentPath()]: comment });
    await assertSucceeds(get(ref(t.as(ATHLETE, claims.athlete), `raceComments/${ATHLETE}`)));
    await assertFails(get(ref(t.as(OTHER_ATHLETE, claims.athlete), `raceComments/${ATHLETE}`)));
    await assertFails(get(ref(t.as(VISITOR, claims.visitor), `raceComments/${ATHLETE}`)));
    await assertFails(get(ref(t.as(OTHER_VISITOR, claims.visitor), `raceComments/${ATHLETE}`)));
    await assertFails(get(ref(t.anon(), `raceComments/${ATHLETE}`)));
  });

  it("refuses a read of the comments root, so no one reads every owner's comments", async () => {
    await t.seed({ [commentPath()]: comment });
    await assertFails(get(ref(t.as(ATHLETE, claims.athlete), "raceComments")));
  });

  it("refuses every client write, since functions post and hide comments", async () => {
    await t.seed({ [racePath()]: race, [commentPath()]: comment });
    await assertFails(set(ref(t.as(ATHLETE, claims.athlete), commentPath("rc-2")), { ...comment, id: "rc-2" }));
    await assertFails(set(ref(t.as(ATHLETE, claims.athlete), `${commentPath()}/status`), "hidden"));
    await assertFails(set(ref(t.as(VISITOR, claims.visitor), commentPath("rc-3")), { ...comment, id: "rc-3" }));
    await assertFails(set(ref(t.anon(), commentPath("rc-4")), { ...comment, id: "rc-4" }));
  });
});

describe("raceLinks are closed to clients", () => {
  it("refuses every client read and write of raceLinks, the owner's included", async () => {
    await t.seed({ [`raceLinks/${LINK}`]: { athleteId: ATHLETE } });
    await assertFails(get(ref(t.as(ATHLETE, claims.athlete), `raceLinks/${LINK}`)));
    await assertFails(get(ref(t.as(VISITOR, claims.visitor), "raceLinks")));
    await assertFails(get(ref(t.anon(), `raceLinks/${LINK}`)));
    await assertFails(set(ref(t.as(ATHLETE, claims.athlete), "raceLinks/22222222-2222-4222-8222-222222222222"), { athleteId: ATHLETE }));
  });
});
