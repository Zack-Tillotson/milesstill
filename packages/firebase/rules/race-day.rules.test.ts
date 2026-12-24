import { describe, it } from "vitest";
import { assertFails, assertSucceeds } from "@firebase/rules-unit-testing";
import { get, ref, set } from "firebase/database";
import { ADMIN, ATHLETE, claims, COACH, OTHER_ATHLETE, OTHER_COACH, relationship, useRulesEnv } from "./helpers";

const t = useRulesEnv();

const EVENT = "event-1";
const event = {
  id: EVENT,
  athleteId: ATHLETE,
  name: "City 10K",
  date: "2027-03-14",
  coachNotes: "Start slow",
  linkId: "11111111-1111-4111-8111-111111111111",
  shareFields: { notes: true, checkIns: true },
  commentsEnabled: true,
  active: true,
  deactivatesAt: 1_776_000_000_000,
  createdAt: 1,
};
const eventPath = `raceEvents/${ATHLETE}/${EVENT}`;
const checkIn = (overrides: Record<string, unknown> = {}) => ({ id: "ci-1", time: 1_700_000_000_000, note: "Mile 3", source: "manual", ...overrides });
const checkInPath = (id = "ci-1", event = EVENT, athlete = ATHLETE) => `raceEvents/${athlete}/${event}/checkIns/${id}`;
// The index functions keep, so the rules can find an event's athlete from its id (HLD 9.1 addition).
const ownerIndex = { [`raceEventOwner/${EVENT}`]: ATHLETE };
const comment = { id: "rc-1", eventId: EVENT, authorName: "Pat", text: "Go Sam!", status: "visible", createdAt: 1 };

describe("race events are read by the athlete and their active coach; functions write them", () => {
  it("lets the athlete and their active coach read the event", async () => {
    await t.seed({ ...relationship(COACH, ATHLETE), [eventPath]: event });
    await assertSucceeds(get(ref(t.as(ATHLETE, claims.athlete), eventPath)));
    await assertSucceeds(get(ref(t.as(COACH, claims.coach), eventPath)));
  });

  it("refuses a different coach, a different athlete, an admin, and a signed-out visitor", async () => {
    await t.seed({ ...relationship(COACH, ATHLETE), [eventPath]: event });
    await assertFails(get(ref(t.as(OTHER_COACH, claims.coach), eventPath)));
    await assertFails(get(ref(t.as(OTHER_ATHLETE, claims.athlete), eventPath)));
    await assertFails(get(ref(t.as(ADMIN, claims.admin), eventPath)));
    await assertFails(get(ref(t.anon(), eventPath)));
  });

  it("refuses the athlete writing the event, since saveRaceEvent and setCommenting write it", async () => {
    await assertFails(set(ref(t.as(ATHLETE, claims.athlete), eventPath), event));
    await t.seed({ [eventPath]: event });
    await assertFails(set(ref(t.as(ATHLETE, claims.athlete), `${eventPath}/commentsEnabled`), false));
    await assertFails(set(ref(t.as(ATHLETE, claims.suspendedAthlete), eventPath), null));
  });
});

describe("check-ins: the athlete adds manual check-ins to their own event", () => {
  it("lets the athlete add a manual check-in, with a position", async () => {
    await t.seed({ [eventPath]: event });
    await assertSucceeds(set(ref(t.as(ATHLETE, claims.athlete), checkInPath()), checkIn({ position: { lat: 51.5, lng: -0.12 } })));
  });

  it("refuses a check-in that is not manual, or has no source", async () => {
    await t.seed({ [eventPath]: event });
    const athlete = t.as(ATHLETE, claims.athlete);
    await assertFails(set(ref(athlete, checkInPath()), checkIn({ source: "live" })));
    const { source: _omit, ...noSource } = checkIn();
    await assertFails(set(ref(athlete, checkInPath()), noSource));
  });

  it("lets the athlete add a place in their own words, up to 80 characters, as the app does", async () => {
    await t.seed({ [eventPath]: event });
    const athlete = t.as(ATHLETE, claims.athlete);
    await assertSucceeds(set(ref(athlete, checkInPath("ci-1")), checkIn({ place: "Mile 18" })));
    await assertSucceeds(set(ref(athlete, checkInPath("ci-2")), checkIn({ id: "ci-2", place: "p".repeat(80) })));
    await assertFails(set(ref(athlete, checkInPath("ci-3")), checkIn({ id: "ci-3", place: "p".repeat(81) })));
    await assertFails(set(ref(athlete, checkInPath("ci-4")), checkIn({ id: "ci-4", place: 18 })));
  });

  it("refuses a note over 280 characters, the limit the app shows", async () => {
    await t.seed({ [eventPath]: event });
    const athlete = t.as(ATHLETE, claims.athlete);
    await assertSucceeds(set(ref(athlete, checkInPath("ci-1")), checkIn({ note: "n".repeat(280) })));
    await assertFails(set(ref(athlete, checkInPath("ci-2")), checkIn({ note: "n".repeat(281) })));
    await assertFails(set(ref(athlete, checkInPath("ci-3")), checkIn({ position: { lat: 91, lng: 0 } })));
    await assertFails(set(ref(athlete, checkInPath("ci-4")), checkIn({ position: { lat: 0, lng: 181 } })));
  });

  it("refuses a check-in on an event that does not exist, or on another athlete's event", async () => {
    await assertFails(set(ref(t.as(ATHLETE, claims.athlete), checkInPath()), checkIn()));
    await t.seed({ [`raceEvents/${OTHER_ATHLETE}/${EVENT}`]: { ...event, athleteId: OTHER_ATHLETE } });
    await assertFails(set(ref(t.as(ATHLETE, claims.athlete), checkInPath("ci-1", EVENT, OTHER_ATHLETE)), checkIn()));
  });

  it("refuses check-ins from a coach, a suspended athlete, and a signed-out visitor, and lets the coach read them", async () => {
    await t.seed({ ...relationship(COACH, ATHLETE), [eventPath]: { ...event, checkIns: { "ci-1": checkIn() } } });
    await assertFails(set(ref(t.as(COACH, claims.coach), checkInPath("ci-2")), checkIn({ id: "ci-2" })));
    await assertFails(set(ref(t.as(ATHLETE, claims.suspendedAthlete), checkInPath("ci-2")), checkIn({ id: "ci-2" })));
    await assertFails(set(ref(t.anon(), checkInPath("ci-2")), checkIn({ id: "ci-2" })));
    await assertSucceeds(get(ref(t.as(COACH, claims.coach), checkInPath())));
    await assertFails(get(ref(t.as(OTHER_COACH, claims.coach), checkInPath())));
  });
});

describe("raceEventOwner: functions write the index; the athlete reads their own entry", () => {
  it("lets the athlete read their own index entry, and no one else", async () => {
    await t.seed(ownerIndex);
    await assertSucceeds(get(ref(t.as(ATHLETE, claims.athlete), `raceEventOwner/${EVENT}`)));
    await assertFails(get(ref(t.as(OTHER_ATHLETE, claims.athlete), `raceEventOwner/${EVENT}`)));
    await assertFails(get(ref(t.as(COACH, claims.coach), `raceEventOwner/${EVENT}`)));
    await assertFails(get(ref(t.anon(), `raceEventOwner/${EVENT}`)));
  });

  it("refuses every client write", async () => {
    await assertFails(set(ref(t.as(ATHLETE, claims.athlete), `raceEventOwner/${EVENT}`), OTHER_ATHLETE));
  });
});

describe("race comments: the event's athlete and coach read them; followers reach them by function", () => {
  it("lets the athlete and the event's active coach read the comments", async () => {
    await t.seed({ ...relationship(COACH, ATHLETE), ...ownerIndex, [`raceComments/${EVENT}/rc-1`]: comment });
    await assertSucceeds(get(ref(t.as(ATHLETE, claims.athlete), `raceComments/${EVENT}`)));
    await assertSucceeds(get(ref(t.as(COACH, claims.coach), `raceComments/${EVENT}/rc-1`)));
  });

  it("refuses another athlete, another coach, an admin, and a signed-out visitor", async () => {
    await t.seed({ ...relationship(COACH, ATHLETE), ...ownerIndex, [`raceComments/${EVENT}/rc-1`]: comment });
    await assertFails(get(ref(t.as(OTHER_ATHLETE, claims.athlete), `raceComments/${EVENT}`)));
    await assertFails(get(ref(t.as(OTHER_COACH, claims.coach), `raceComments/${EVENT}`)));
    await assertFails(get(ref(t.as(ADMIN, claims.admin), `raceComments/${EVENT}`)));
    await assertFails(get(ref(t.anon(), `raceComments/${EVENT}`)));
  });

  it("refuses a coach whose relationship has ended", async () => {
    await t.seed({ ...relationship(COACH, ATHLETE, "ended"), ...ownerIndex, [`raceComments/${EVENT}/rc-1`]: comment });
    await assertFails(get(ref(t.as(COACH, claims.coach), `raceComments/${EVENT}`)));
  });

  it("refuses every client write, since functions post and hide comments", async () => {
    await t.seed({ ...relationship(COACH, ATHLETE), ...ownerIndex, [`raceComments/${EVENT}/rc-1`]: comment });
    await assertFails(set(ref(t.as(ATHLETE, claims.athlete), `raceComments/${EVENT}/rc-2`), { ...comment, id: "rc-2" }));
    await assertFails(set(ref(t.as(ATHLETE, claims.athlete), `raceComments/${EVENT}/rc-1/status`), "hidden"));
    await assertFails(set(ref(t.anon(), `raceComments/${EVENT}/rc-3`), { ...comment, id: "rc-3" }));
  });
});

describe("raceLinks and the rest of race day are closed to clients", () => {
  it("refuses every client read and write of raceLinks", async () => {
    await t.seed({ "raceLinks/11111111-1111-4111-8111-111111111111": { athleteId: ATHLETE, eventId: EVENT } });
    await assertFails(get(ref(t.as(ATHLETE, claims.athlete), "raceLinks/11111111-1111-4111-8111-111111111111")));
    await assertFails(get(ref(t.as(ADMIN, claims.admin), "raceLinks")));
    await assertFails(set(ref(t.as(ATHLETE, claims.athlete), "raceLinks/22222222-2222-4222-8222-222222222222"), { athleteId: ATHLETE, eventId: EVENT }));
  });
});
