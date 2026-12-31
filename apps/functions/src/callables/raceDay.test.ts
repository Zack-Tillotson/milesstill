import { describe, expect, it } from "vitest";
import { planPath, raceCommentLimitPath, raceCommentPath, raceCommentsPath, racePath, raceLinkPath } from "@milesstill/firebase/paths";
import { raceDeactivationAt } from "@milesstill/race-day";
import { asUser, asVisitor, expectCode, seedAccount, testEnv, uuidFor, type TestEnv } from "../lib/testing";
import { RACE_COMMENT_LIMITS, getRacePublic, hideComment, postRaceComment, saveRaceEvent, setCommenting } from "./raceDay";

const LINK_UNKNOWN = "6f1c2a3e-1111-4444-8888-aaaaaaaaaaaa";
const MIN = 60 * 1000;
const DAY = 24 * 60 * MIN;
const SHARE_ALL = { notes: true, checkIns: true };
const SHARE_NONE = { notes: false, checkIns: false };

/** An owner with one race on 2027-01-10 (the test clock's day). */
async function raceEnv(options: { commentsEnabled?: boolean } = {}): Promise<{ env: TestEnv; linkId: string }> {
  const env = testEnv();
  seedAccount(env, "ath", { owner: true, displayName: "Alex Chen" });
  const race = await saveRaceEvent.handle(
    asUser("ath", {
      name: "Harbor Marathon",
      date: "2027-01-10",
      notes: "Go out at 5:10 per km",
      shareFields: SHARE_ALL,
      commentsEnabled: options.commentsEnabled ?? true,
    }),
    env.deps,
  );
  return { env, linkId: race.linkId };
}

describe("saveRaceEvent", () => {
  it("refuses a signed-in account that is not the owner", async () => {
    const env = testEnv();
    seedAccount(env, "visitor", {});
    await expectCode(saveRaceEvent.handle(asVisitor("visitor", { name: "x", date: "2027-01-10", shareFields: SHARE_NONE }), env.deps), "permission-denied");
    expect(env.db.value(racePath("visitor"))).toBeNull();
  });

  it("creates the race with a link UUID, and the link that points back to the owner", async () => {
    const { env, linkId } = await raceEnv();
    const race = env.db.value(racePath("ath"));
    expect(race).toMatchObject({
      name: "Harbor Marathon",
      date: "2027-01-10",
      notes: "Go out at 5:10 per km",
      linkId,
      commentsEnabled: true,
      active: true,
      deactivatesAt: raceDeactivationAt("2027-01-10"),
      createdAt: env.now(),
      updatedAt: env.now(),
    });
    expect(linkId).toMatch(/^[0-9a-f-]{36}$/);
    expect(env.db.value(raceLinkPath(linkId))).toEqual({ athleteId: "ath" });
  });

  it("does not create a plan: a race saved before a plan leaves the plan alone", async () => {
    const { env } = await raceEnv();
    expect(env.db.value(planPath("ath"))).toBeNull();
  });

  it("sets the plan's end to the race date when there is a plan, and keeps the rest of the plan", async () => {
    const env = testEnv();
    seedAccount(env, "ath", { owner: true });
    env.db.seed(planPath("ath"), { startDate: "2026-12-01", endDate: "2026-12-14", description: "Base", createdAt: 1, updatedAt: 1 });
    await saveRaceEvent.handle(asUser("ath", { name: "Harbor", date: "2027-01-10", shareFields: SHARE_NONE }), env.deps);
    expect(env.db.value(planPath("ath"))).toEqual({
      startDate: "2026-12-01",
      endDate: "2027-01-10",
      description: "Base",
      createdAt: 1,
      updatedAt: env.now(),
    });
  });

  it("saves the race's unit and goals, and keeps them when an update leaves them out", async () => {
    const { env } = await raceEnv();
    const set = await saveRaceEvent.handle(
      asUser("ath", { name: "Harbor Marathon", date: "2027-01-10", shareFields: SHARE_ALL, units: "km", goalDistanceMetres: 42_195, goalPaceSecondsPerKm: 312 }),
      env.deps,
    );
    expect(set).toMatchObject({ units: "km", goalDistanceMetres: 42_195, goalPaceSecondsPerKm: 312 });
    const kept = await saveRaceEvent.handle(asUser("ath", { name: "Harbor Marathon 2", date: "2027-01-10", shareFields: SHARE_ALL }), env.deps);
    expect(kept).toMatchObject({ units: "km", goalDistanceMetres: 42_195, goalPaceSecondsPerKm: 312 });
    expect(env.db.value(racePath("ath"))).toMatchObject({ units: "km" });
  });

  it("clears the unit and goals when they are sent as null, so the viewer's own setting applies again", async () => {
    const { env } = await raceEnv();
    await saveRaceEvent.handle(asUser("ath", { name: "Harbor Marathon", date: "2027-01-10", shareFields: SHARE_ALL, units: "mi", goalDistanceMetres: 10_000 }), env.deps);
    const cleared = await saveRaceEvent.handle(
      asUser("ath", { name: "Harbor Marathon", date: "2027-01-10", shareFields: SHARE_ALL, units: null, goalDistanceMetres: null }),
      env.deps,
    );
    expect(cleared).not.toHaveProperty("units");
    expect(cleared).not.toHaveProperty("goalDistanceMetres");
    expect(env.db.value(racePath("ath"))).not.toHaveProperty("units");
  });

  it("refuses a unit that is not miles or kilometers, and a goal pace out of range", async () => {
    const env = testEnv();
    seedAccount(env, "ath", { owner: true });
    await expectCode(saveRaceEvent.handle(asUser("ath", { name: "5K", date: "2027-01-10", shareFields: SHARE_NONE, units: "yards" }), env.deps), "invalid-argument");
    await expectCode(saveRaceEvent.handle(asUser("ath", { name: "5K", date: "2027-01-10", shareFields: SHARE_NONE, goalPaceSecondsPerKm: 0 }), env.deps), "invalid-argument");
  });

  it("starts with commenting off and the link active when not told otherwise", async () => {
    const env = testEnv();
    seedAccount(env, "ath", { owner: true });
    const race = await saveRaceEvent.handle(asUser("ath", { name: "5K", date: "2027-01-10", shareFields: SHARE_NONE }), env.deps);
    expect(race).toMatchObject({ commentsEnabled: false, active: true });
    expect("notes" in race).toBe(false);
  });

  it("updates the race, recomputes the deactivation, keeps its link, and keeps its check-ins", async () => {
    const { env, linkId } = await raceEnv();
    env.db.seed(`${racePath("ath")}/checkIns/c1`, { id: "c1", time: 5, note: "Mile 10", source: "manual" });

    const updated = await saveRaceEvent.handle(
      asUser("ath", { name: "Harbor Marathon 2", date: "2027-03-20", shareFields: { notes: false, checkIns: true }, active: true }),
      env.deps,
    );

    expect(updated).toMatchObject({ linkId, name: "Harbor Marathon 2", date: "2027-03-20", deactivatesAt: raceDeactivationAt("2027-03-20") });
    // Notes were not in the input, so the stored note stays.
    expect(updated.notes).toBe("Go out at 5:10 per km");
    expect(env.db.value(racePath("ath")).checkIns).toEqual({ c1: { id: "c1", time: 5, note: "Mile 10", source: "manual" } });
    expect(env.db.value(racePath("ath")).notes).toBe("Go out at 5:10 per km");
  });

  it("clears the notes when they are sent blank", async () => {
    const { env } = await raceEnv();
    const updated = await saveRaceEvent.handle(asUser("ath", { name: "H", date: "2027-01-10", notes: "  ", shareFields: SHARE_NONE }), env.deps);
    expect(updated.notes).toBeUndefined();
    expect(env.db.value(racePath("ath")).notes).toBeUndefined();
  });

  it("deactivates when told to, and the link then reads as not found", async () => {
    const { env, linkId } = await raceEnv();
    await saveRaceEvent.handle(asUser("ath", { name: "H", date: "2027-01-10", shareFields: SHARE_NONE, active: false }), env.deps);
    await expectCode(getRacePublic.handle(asUser(null, { linkId }), env.deps), "not-found");
  });

  it("gives another owner their own race and link, and leaves the first owner's link alone", async () => {
    const { env, linkId } = await raceEnv();
    seedAccount(env, "other", { owner: true });
    const otherRace = await saveRaceEvent.handle(asUser("other", { name: "Other", date: "2027-01-10", shareFields: SHARE_NONE }), env.deps);
    expect(otherRace.linkId).not.toBe(linkId);
    expect(env.db.value(raceLinkPath(linkId))).toEqual({ athleteId: "ath" });
    expect(env.db.value(raceLinkPath(otherRace.linkId))).toEqual({ athleteId: "other" });
  });
});

describe("setCommenting and hideComment", () => {
  it("turns commenting on and off for the owner's race", async () => {
    const { env } = await raceEnv({ commentsEnabled: true });
    await expect(setCommenting.handle(asUser("ath", { commentsEnabled: false }), env.deps)).resolves.toEqual({ commentsEnabled: false });
    expect(env.db.value(racePath("ath")).commentsEnabled).toBe(false);
  });

  it("refuses setCommenting for an owner who has no race", async () => {
    const { env } = await raceEnv();
    seedAccount(env, "other", { owner: true });
    await expectCode(setCommenting.handle(asUser("other", { commentsEnabled: false }), env.deps), "not-found");
    expect(env.db.value(racePath("ath")).commentsEnabled).toBe(true);
  });

  it("hides and shows a comment, and refuses a deleted one", async () => {
    const { env, linkId } = await raceEnv();
    const posted = await postRaceComment.handle(asUser(null, { linkId, authorName: "Sam", text: "Go Alex" }), env.deps);

    await expect(hideComment.handle(asUser("ath", { commentId: posted.commentId, status: "hidden" }), env.deps)).resolves.toEqual({ status: "hidden" });
    expect(env.db.value(raceCommentPath("ath", posted.commentId)).status).toBe("hidden");
    await expect(hideComment.handle(asUser("ath", { commentId: posted.commentId, status: "visible" }), env.deps)).resolves.toEqual({ status: "visible" });

    env.db.seed(raceCommentPath("ath", posted.commentId), { id: posted.commentId, authorName: "Sam", text: "x", status: "deleted", createdAt: 1 });
    await expectCode(hideComment.handle(asUser("ath", { commentId: posted.commentId, status: "visible" }), env.deps), "failed-precondition");
  });

  it("returns not-found for a comment that does not exist", async () => {
    const { env } = await raceEnv();
    await expectCode(hideComment.handle(asUser("ath", { commentId: "nope", status: "hidden" }), env.deps), "not-found");
  });

  it("refuses to hide a comment for an owner who has no race, so another owner's comments are out of reach", async () => {
    const { env, linkId } = await raceEnv();
    const posted = await postRaceComment.handle(asUser(null, { linkId, authorName: "Sam", text: "Go" }), env.deps);
    seedAccount(env, "other", { owner: true });
    await expectCode(hideComment.handle(asUser("other", { commentId: posted.commentId, status: "hidden" }), env.deps), "not-found");
    expect(env.db.value(raceCommentPath("ath", posted.commentId)).status).toBe("visible");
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

  it("refuses a link whose race has been deactivated", async () => {
    const { env, linkId } = await raceEnv();
    await saveRaceEvent.handle(asUser("ath", { name: "H", date: "2027-01-10", shareFields: SHARE_NONE, active: false }), env.deps);
    await expectCode(postRaceComment.handle(asUser(null, { linkId, authorName: "A", text: "hi" }), env.deps), "not-found");
  });

  it("refuses a link past its deactivation day, even though the owner never deactivated it", async () => {
    const { env, linkId } = await raceEnv();
    env.setNow(raceDeactivationAt("2027-01-10"));
    await expectCode(postRaceComment.handle(asUser(null, { linkId, authorName: "A", text: "hi" }), env.deps), "not-found");
  });

  it("refuses when the owner has turned commenting off, and writes nothing", async () => {
    const { env, linkId } = await raceEnv({ commentsEnabled: false });
    await expectCode(postRaceComment.handle(asUser(null, { linkId, authorName: "A", text: "hi" }), env.deps), "failed-precondition");
    expect(env.db.value(raceCommentsPath("ath"))).toBeNull();
  });

  it("writes a visible, named comment under the owner, and returns its id and time", async () => {
    const { env, linkId } = await raceEnv();
    const result = await postRaceComment.handle(asUser(null, { linkId, authorName: "  Sam Rivera ", text: " Go Alex! " }), env.deps);
    expect(result).toEqual({ commentId: result.commentId, createdAt: env.now() });
    expect(env.db.value(raceCommentPath("ath", result.commentId))).toEqual({
      id: result.commentId,
      authorName: "Sam Rivera",
      text: "Go Alex!",
      status: "visible",
      createdAt: env.now(),
    });
  });

  it("allows five comments in ten minutes, then refuses the sixth and writes nothing for it", async () => {
    const { env, linkId } = await raceEnv();
    for (let i = 0; i < RACE_COMMENT_LIMITS.perTenMinutes; i++) {
      await postRaceComment.handle(asUser(null, { linkId, authorName: "A", text: `c${i}` }), env.deps);
      env.advance(MIN);
    }
    await expectCode(postRaceComment.handle(asUser(null, { linkId, authorName: "A", text: "one too many" }), env.deps), "resource-exhausted");
    expect(Object.keys(env.db.value(raceCommentsPath("ath")))).toHaveLength(5);
  });

  it("allows comments again once the ten-minute window has passed", async () => {
    const { env, linkId } = await raceEnv();
    for (let i = 0; i < 5; i++) await postRaceComment.handle(asUser(null, { linkId, authorName: "A", text: `c${i}` }), env.deps);
    await expectCode(postRaceComment.handle(asUser(null, { linkId, authorName: "A", text: "x" }), env.deps), "resource-exhausted");
    env.advance(RACE_COMMENT_LIMITS.tenMinutesMs);
    await expect(postRaceComment.handle(asUser(null, { linkId, authorName: "A", text: "x" }), env.deps)).resolves.toBeDefined();
  });

  it("allows twenty comments in a day, spread over windows, then refuses the twenty-first", async () => {
    const { env, linkId } = await raceEnv();
    for (let i = 0; i < 20; i++) {
      await postRaceComment.handle(asUser(null, { linkId, authorName: "A", text: `c${i}` }), env.deps);
      env.advance(11 * MIN); // every window has passed, so only the daily limit can refuse
    }
    await expectCode(postRaceComment.handle(asUser(null, { linkId, authorName: "A", text: "x" }), env.deps), "resource-exhausted");
    // Once the first comment is more than a day old, one slot is free again.
    env.advance(DAY);
    await expect(postRaceComment.handle(asUser(null, { linkId, authorName: "A", text: "x" }), env.deps)).resolves.toBeDefined();
  });

  it("keeps the limit per link: another owner's race is not affected", async () => {
    const { env, linkId } = await raceEnv();
    for (let i = 0; i < 5; i++) await postRaceComment.handle(asUser(null, { linkId, authorName: "A", text: `c${i}` }), env.deps);
    seedAccount(env, "ath2", { owner: true });
    const other = await saveRaceEvent.handle(asUser("ath2", { name: "Other", date: "2027-01-10", shareFields: SHARE_NONE, commentsEnabled: true }), env.deps);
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

  it("returns only the shared fields and visible comments, and never the owner, the link, or the deactivation time", async () => {
    const { env, linkId } = await raceEnv();
    env.db.seed(`${racePath("ath")}/checkIns/c1`, { id: "c1", time: 1000, note: "Mile 10", position: { lat: 1, lng: 2 }, source: "manual" });
    const shown = await postRaceComment.handle(asUser(null, { linkId, authorName: "Sam", text: "Visible" }), env.deps);
    const hidden = await postRaceComment.handle(asUser(null, { linkId, authorName: "Bad", text: "Hidden" }), env.deps);
    await hideComment.handle(asUser("ath", { commentId: hidden.commentId, status: "hidden" }), env.deps);

    const result = await getRacePublic.handle(asUser(null, { linkId }), env.deps);

    expect(result).toEqual({
      name: "Harbor Marathon",
      date: "2027-01-10",
      notes: "Go out at 5:10 per km",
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

  it("hides the notes and check-ins the owner did not share", async () => {
    const { env, linkId } = await raceEnv();
    env.db.seed(`${racePath("ath")}/checkIns/c1`, { id: "c1", time: 1, note: "n", source: "manual" });
    await saveRaceEvent.handle(asUser("ath", { name: "Harbor Marathon", date: "2027-01-10", shareFields: SHARE_NONE, commentsEnabled: true }), env.deps);
    const result = await getRacePublic.handle(asUser(null, { linkId }), env.deps);
    expect(result.notes).toBeUndefined();
    expect(result.checkIns).toEqual([]);
  });

  it("is not-found after the link's last day", async () => {
    const { env, linkId } = await raceEnv();
    env.setNow(raceDeactivationAt("2027-01-10"));
    await expectCode(getRacePublic.handle(asUser(null, { linkId }), env.deps), "not-found");
  });

  it("is not-found for a link that names an owner with no race", async () => {
    const env = testEnv();
    env.db.seed(raceLinkPath(LINK_UNKNOWN), { athleteId: "ath" });
    await expectCode(getRacePublic.handle(asUser(null, { linkId: LINK_UNKNOWN }), env.deps), "not-found");
  });

  it("is not-found for a link that no longer names the owner's race", async () => {
    const { env, linkId } = await raceEnv();
    env.db.seed(raceLinkPath(uuidFor(9)), { athleteId: "ath" });
    await expectCode(getRacePublic.handle(asUser(null, { linkId: uuidFor(9) }), env.deps), "not-found");
    await expect(getRacePublic.handle(asUser(null, { linkId }), env.deps)).resolves.toBeDefined();
  });
});
