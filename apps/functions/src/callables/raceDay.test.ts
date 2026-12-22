import { describe, expect, it } from "vitest";
import { raceCommentLimitPath, raceCommentPath, raceCommentsPath, raceEventOwnerPath, raceEventPath, raceLinkPath } from "@milesstill/firebase/paths";
import { raceDeactivationAt } from "@milesstill/race-day";
import { asUser, expectCode, seedAccount, testEnv, uuidFor, type TestEnv } from "../lib/testing";
import { RACE_COMMENT_LIMITS, getRacePublic, hideComment, postRaceComment, saveRaceEvent, setCommenting } from "./raceDay";

const LINK_UNKNOWN = "6f1c2a3e-1111-4444-8888-aaaaaaaaaaaa";
const MIN = 60 * 1000;
const DAY = 24 * 60 * MIN;

/** An athlete with one race event on 2027-01-10 (the test clock's day). */
async function eventEnv(options: { commentsEnabled?: boolean } = {}): Promise<{ env: TestEnv; eventId: string; linkId: string }> {
  const env = testEnv();
  seedAccount(env, "ath", { roles: ["athlete"], status: "active", displayName: "Alex Chen" });
  const event = await saveRaceEvent.handle(
    asUser("ath", {
      name: "Harbour Marathon",
      date: "2027-01-10",
      coachNotes: "Go out at 5:10 per km",
      shareFields: { notes: true, checkIns: true },
      commentsEnabled: options.commentsEnabled ?? true,
    }),
    env.deps,
  );
  return { env, eventId: event.id, linkId: event.linkId };
}

describe("saveRaceEvent", () => {
  it("refuses a coach, who cannot save race events", async () => {
    const env = testEnv();
    seedAccount(env, "coach", { roles: ["coach"], status: "active" });
    await expectCode(
      saveRaceEvent.handle(asUser("coach", { name: "x", date: "2027-01-10", shareFields: { notes: false, checkIns: false } }), env.deps),
      "permission-denied",
    );
  });

  it("creates the event with a link UUID, the reverse link, and the owner index", async () => {
    const { env, eventId, linkId } = await eventEnv();
    const event = env.db.value(raceEventPath("ath", eventId));
    expect(event).toMatchObject({
      id: eventId,
      athleteId: "ath",
      name: "Harbour Marathon",
      date: "2027-01-10",
      coachNotes: "Go out at 5:10 per km",
      linkId,
      commentsEnabled: true,
      active: true,
      deactivatesAt: raceDeactivationAt("2027-01-10"),
      createdAt: env.now(),
    });
    expect(linkId).toMatch(/^[0-9a-f-]{36}$/);
    expect(env.db.value(raceLinkPath(linkId))).toEqual({ athleteId: "ath", eventId });
    expect(env.db.value(raceEventOwnerPath(eventId))).toBe("ath");
  });

  it("saves the race's unit and goals, and keeps them when an update leaves them out", async () => {
    const { env, eventId } = await eventEnv();
    const shareFields = { notes: true, checkIns: true };
    const set = await saveRaceEvent.handle(
      asUser("ath", { eventId, name: "Harbour Marathon", date: "2027-01-10", shareFields, units: "km", goalDistanceMetres: 42_195, goalPaceSecondsPerKm: 312 }),
      env.deps,
    );
    expect(set).toMatchObject({ units: "km", goalDistanceMetres: 42_195, goalPaceSecondsPerKm: 312 });
    const kept = await saveRaceEvent.handle(asUser("ath", { eventId, name: "Harbour Marathon 2", date: "2027-01-10", shareFields }), env.deps);
    expect(kept).toMatchObject({ units: "km", goalDistanceMetres: 42_195, goalPaceSecondsPerKm: 312 });
    expect(env.db.value(raceEventPath("ath", eventId))).toMatchObject({ units: "km" });
  });

  it("clears the unit and goals when they are sent as null, so the viewer's own setting applies again", async () => {
    const { env, eventId } = await eventEnv();
    const shareFields = { notes: true, checkIns: true };
    await saveRaceEvent.handle(asUser("ath", { eventId, name: "Harbour Marathon", date: "2027-01-10", shareFields, units: "mi", goalDistanceMetres: 10_000 }), env.deps);
    const cleared = await saveRaceEvent.handle(
      asUser("ath", { eventId, name: "Harbour Marathon", date: "2027-01-10", shareFields, units: null, goalDistanceMetres: null }),
      env.deps,
    );
    expect(cleared).not.toHaveProperty("units");
    expect(cleared).not.toHaveProperty("goalDistanceMetres");
    expect(env.db.value(raceEventPath("ath", eventId))).not.toHaveProperty("units");
  });

  it("refuses a unit that is not miles or kilometres, and a goal pace out of range", async () => {
    const env = testEnv();
    seedAccount(env, "ath", { roles: ["athlete"], status: "active" });
    const shareFields = { notes: false, checkIns: false };
    await expectCode(saveRaceEvent.handle(asUser("ath", { name: "5K", date: "2027-01-10", shareFields, units: "yards" }), env.deps), "invalid-argument");
    await expectCode(saveRaceEvent.handle(asUser("ath", { name: "5K", date: "2027-01-10", shareFields, goalPaceSecondsPerKm: 0 }), env.deps), "invalid-argument");
  });

  it("starts with commenting off and the link active when not told otherwise", async () => {
    const env = testEnv();
    seedAccount(env, "ath", { roles: ["athlete"], status: "active" });
    const event = await saveRaceEvent.handle(asUser("ath", { name: "5K", date: "2027-01-10", shareFields: { notes: false, checkIns: false } }), env.deps);
    expect(event).toMatchObject({ commentsEnabled: false, active: true });
    expect("coachNotes" in event).toBe(false);
  });

  it("updates an event, recomputes the deactivation, and keeps its check-ins", async () => {
    const { env, eventId, linkId } = await eventEnv();
    env.db.seed(`${raceEventPath("ath", eventId)}/checkIns/c1`, { id: "c1", time: 5, note: "Mile 10", source: "manual" });

    const updated = await saveRaceEvent.handle(
      asUser("ath", { eventId, name: "Harbour Marathon 2", date: "2027-03-20", shareFields: { notes: false, checkIns: true }, active: true }),
      env.deps,
    );

    expect(updated).toMatchObject({ id: eventId, linkId, name: "Harbour Marathon 2", date: "2027-03-20", deactivatesAt: raceDeactivationAt("2027-03-20") });
    // Coach notes were not in the input, so the stored note stays.
    expect(updated.coachNotes).toBe("Go out at 5:10 per km");
    expect(env.db.value(raceEventPath("ath", eventId)).checkIns).toEqual({ c1: { id: "c1", time: 5, note: "Mile 10", source: "manual" } });
    expect(env.db.value(raceEventPath("ath", eventId)).coachNotes).toBe("Go out at 5:10 per km");
  });

  it("clears the coach notes when they are sent blank", async () => {
    const { env, eventId } = await eventEnv();
    const updated = await saveRaceEvent.handle(
      asUser("ath", { eventId, name: "H", date: "2027-01-10", coachNotes: "  ", shareFields: { notes: false, checkIns: false } }),
      env.deps,
    );
    expect(updated.coachNotes).toBeUndefined();
    expect(env.db.value(raceEventPath("ath", eventId)).coachNotes).toBeUndefined();
  });

  it("deactivates when told to, and the link then reads as not found", async () => {
    const { env, eventId, linkId } = await eventEnv();
    await saveRaceEvent.handle(asUser("ath", { eventId, name: "H", date: "2027-01-10", shareFields: { notes: false, checkIns: false }, active: false }), env.deps);
    await expectCode(getRacePublic.handle(asUser(null, { linkId }), env.deps), "not-found");
  });

  it("returns not-found when updating another athlete's event", async () => {
    const { env, eventId } = await eventEnv();
    seedAccount(env, "other", { roles: ["athlete"], status: "active" });
    await expectCode(
      saveRaceEvent.handle(asUser("other", { eventId, name: "x", date: "2027-01-10", shareFields: { notes: false, checkIns: false } }), env.deps),
      "not-found",
    );
  });
});

describe("setCommenting and hideComment", () => {
  it("turns commenting on and off for the athlete's own event", async () => {
    const { env, eventId } = await eventEnv({ commentsEnabled: true });
    await expect(setCommenting.handle(asUser("ath", { eventId, commentsEnabled: false }), env.deps)).resolves.toEqual({ commentsEnabled: false });
    expect(env.db.value(raceEventPath("ath", eventId)).commentsEnabled).toBe(false);
  });

  it("refuses setCommenting on an event the athlete does not have", async () => {
    const { env, eventId } = await eventEnv();
    seedAccount(env, "other", { roles: ["athlete"], status: "active" });
    await expectCode(setCommenting.handle(asUser("other", { eventId, commentsEnabled: false }), env.deps), "not-found");
  });

  it("hides and shows a comment, and refuses a deleted one", async () => {
    const { env, eventId, linkId } = await eventEnv();
    const posted = await postRaceComment.handle(asUser(null, { linkId, authorName: "Sam", text: "Go Alex" }), env.deps);

    await expect(hideComment.handle(asUser("ath", { eventId, commentId: posted.commentId, status: "hidden" }), env.deps)).resolves.toEqual({ status: "hidden" });
    expect(env.db.value(raceCommentPath(eventId, posted.commentId)).status).toBe("hidden");
    await expect(hideComment.handle(asUser("ath", { eventId, commentId: posted.commentId, status: "visible" }), env.deps)).resolves.toEqual({ status: "visible" });

    env.db.seed(raceCommentPath(eventId, posted.commentId), { id: posted.commentId, eventId, authorName: "Sam", text: "x", status: "deleted", createdAt: 1 });
    await expectCode(hideComment.handle(asUser("ath", { eventId, commentId: posted.commentId, status: "visible" }), env.deps), "failed-precondition");
  });

  it("returns not-found for a comment that does not exist", async () => {
    const { env, eventId } = await eventEnv();
    await expectCode(hideComment.handle(asUser("ath", { eventId, commentId: "nope", status: "hidden" }), env.deps), "not-found");
  });
});

describe("postRaceComment", () => {
  it("refuses an unknown link", async () => {
    const env = testEnv();
    await expectCode(postRaceComment.handle(asUser(null, { linkId: LINK_UNKNOWN, authorName: "A", text: "hi" }), env.deps), "not-found");
  });

  it("refuses a malformed link before reading anything", async () => {
    const env = testEnv();
    await expectCode(postRaceComment.handle(asUser(null, { linkId: "nope", authorName: "A", text: "hi" }), env.deps), "invalid-argument");
  });

  it("refuses a link whose event has been deactivated", async () => {
    const { env, eventId, linkId } = await eventEnv();
    await saveRaceEvent.handle(asUser("ath", { eventId, name: "H", date: "2027-01-10", shareFields: { notes: false, checkIns: false }, active: false }), env.deps);
    await expectCode(postRaceComment.handle(asUser(null, { linkId, authorName: "A", text: "hi" }), env.deps), "not-found");
  });

  it("refuses a link past its deactivation day, even though the athlete never deactivated it", async () => {
    const { env, linkId } = await eventEnv();
    env.setNow(raceDeactivationAt("2027-01-10"));
    await expectCode(postRaceComment.handle(asUser(null, { linkId, authorName: "A", text: "hi" }), env.deps), "not-found");
  });

  it("refuses when the athlete has turned commenting off", async () => {
    const { env, linkId } = await eventEnv({ commentsEnabled: false });
    const eventIdOf = (e: TestEnv) => Object.keys(e.db.value("raceEvents/ath"))[0];
    await expectCode(postRaceComment.handle(asUser(null, { linkId, authorName: "A", text: "hi" }), env.deps), "failed-precondition");
    expect(env.db.value(raceCommentsPath(eventIdOf(env)))).toBeNull();
  });

  it("writes a visible, named comment and returns its id and time", async () => {
    const { env, eventId, linkId } = await eventEnv();
    const result = await postRaceComment.handle(asUser(null, { linkId, authorName: "  Sam Rivera ", text: " Go Alex! " }), env.deps);
    expect(result).toEqual({ commentId: result.commentId, createdAt: env.now() });
    expect(env.db.value(raceCommentPath(eventId, result.commentId))).toEqual({
      id: result.commentId,
      eventId,
      authorName: "Sam Rivera",
      text: "Go Alex!",
      status: "visible",
      createdAt: env.now(),
    });
  });

  it("allows five comments in ten minutes, then refuses the sixth and writes nothing for it", async () => {
    const { env, eventId, linkId } = await eventEnv();
    for (let i = 0; i < RACE_COMMENT_LIMITS.perTenMinutes; i++) {
      await postRaceComment.handle(asUser(null, { linkId, authorName: "A", text: `c${i}` }), env.deps);
      env.advance(MIN);
    }
    await expectCode(postRaceComment.handle(asUser(null, { linkId, authorName: "A", text: "one too many" }), env.deps), "resource-exhausted");
    expect(Object.keys(env.db.value(raceCommentsPath(eventId)))).toHaveLength(5);
  });

  it("allows comments again once the ten-minute window has passed", async () => {
    const { env, linkId } = await eventEnv();
    for (let i = 0; i < 5; i++) await postRaceComment.handle(asUser(null, { linkId, authorName: "A", text: `c${i}` }), env.deps);
    await expectCode(postRaceComment.handle(asUser(null, { linkId, authorName: "A", text: "x" }), env.deps), "resource-exhausted");
    env.advance(RACE_COMMENT_LIMITS.tenMinutesMs);
    await expect(postRaceComment.handle(asUser(null, { linkId, authorName: "A", text: "x" }), env.deps)).resolves.toBeDefined();
  });

  it("allows twenty comments in a day, spread over windows, then refuses the twenty-first", async () => {
    const { env, linkId } = await eventEnv();
    for (let i = 0; i < 20; i++) {
      await postRaceComment.handle(asUser(null, { linkId, authorName: "A", text: `c${i}` }), env.deps);
      env.advance(11 * MIN); // every window has passed, so only the daily limit can refuse
    }
    await expectCode(postRaceComment.handle(asUser(null, { linkId, authorName: "A", text: "x" }), env.deps), "resource-exhausted");
    // Once the first comment is more than a day old, one slot is free again.
    env.advance(DAY);
    await expect(postRaceComment.handle(asUser(null, { linkId, authorName: "A", text: "x" }), env.deps)).resolves.toBeDefined();
  });

  it("keeps the limit per link: another event is not affected", async () => {
    const { env, linkId } = await eventEnv();
    for (let i = 0; i < 5; i++) await postRaceComment.handle(asUser(null, { linkId, authorName: "A", text: `c${i}` }), env.deps);
    seedAccount(env, "ath2", { roles: ["athlete"], status: "active" });
    const other = await saveRaceEvent.handle(asUser("ath2", { name: "Other", date: "2027-01-10", shareFields: { notes: false, checkIns: false }, commentsEnabled: true }), env.deps);
    await expect(postRaceComment.handle(asUser(null, { linkId: other.linkId, authorName: "B", text: "hi" }), env.deps)).resolves.toBeDefined();
    expect(env.db.value(raceCommentLimitPath(linkId)).times).toHaveLength(5);
  });
});

describe("getRacePublic", () => {
  it("refuses an unknown link, and a malformed one", async () => {
    const env = testEnv();
    await expectCode(getRacePublic.handle(asUser(null, { linkId: LINK_UNKNOWN }), env.deps), "not-found");
    await expectCode(getRacePublic.handle(asUser(null, { linkId: "x" }), env.deps), "invalid-argument");
  });

  it("returns only the shared fields and visible comments, and never the athlete, the link, or the deactivation time", async () => {
    const { env, eventId, linkId } = await eventEnv();
    env.db.seed(`${raceEventPath("ath", eventId)}/checkIns/c1`, { id: "c1", time: 1000, note: "Mile 10", position: { lat: 1, lng: 2 }, source: "manual" });
    const shown = await postRaceComment.handle(asUser(null, { linkId, authorName: "Sam", text: "Visible" }), env.deps);
    const hidden = await postRaceComment.handle(asUser(null, { linkId, authorName: "Bad", text: "Hidden" }), env.deps);
    await hideComment.handle(asUser("ath", { eventId, commentId: hidden.commentId, status: "hidden" }), env.deps);

    const result = await getRacePublic.handle(asUser(null, { linkId }), env.deps);

    expect(result).toEqual({
      name: "Harbour Marathon",
      date: "2027-01-10",
      coachNotes: "Go out at 5:10 per km",
      commentsEnabled: true,
      checkIns: [{ id: "c1", time: 1000, note: "Mile 10", position: { lat: 1, lng: 2 } }],
      comments: [{ id: shown.commentId, authorName: "Sam", text: "Visible", createdAt: env.now() }],
    });
    const serialised = JSON.stringify(result);
    expect(serialised).not.toContain('"ath"');
    expect(serialised).not.toContain(linkId);
    expect(serialised).not.toContain(String(raceDeactivationAt("2027-01-10")));
    expect(serialised).not.toContain("source");
  });

  it("hides the notes and check-ins the athlete did not share", async () => {
    const { env, eventId, linkId } = await eventEnv();
    env.db.seed(`${raceEventPath("ath", eventId)}/checkIns/c1`, { id: "c1", time: 1, note: "n", source: "manual" });
    await saveRaceEvent.handle(asUser("ath", { eventId, name: "Harbour Marathon", date: "2027-01-10", shareFields: { notes: false, checkIns: false }, commentsEnabled: true }), env.deps);
    const result = await getRacePublic.handle(asUser(null, { linkId }), env.deps);
    expect(result.coachNotes).toBeUndefined();
    expect(result.checkIns).toEqual([]);
  });

  it("is not-found after the link's last day", async () => {
    const { env, linkId } = await eventEnv();
    env.setNow(raceDeactivationAt("2027-01-10"));
    await expectCode(getRacePublic.handle(asUser(null, { linkId }), env.deps), "not-found");
  });

  it("is not-found for a link that was never shared with a comment list", async () => {
    const env = testEnv();
    env.db.seed(raceLinkPath(LINK_UNKNOWN), { athleteId: "ath", eventId: uuidFor(9) });
    await expectCode(getRacePublic.handle(asUser(null, { linkId: LINK_UNKNOWN }), env.deps), "not-found");
  });
});
