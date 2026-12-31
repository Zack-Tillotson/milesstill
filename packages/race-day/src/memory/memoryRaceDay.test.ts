import { describe, expect, it } from "vitest";
import { RaceFollowerError } from "../model/errors";
import { raceDeactivationAt, type CheckIn, type Race, type RaceComment } from "../model/records";
import { createMemoryRaceDayPorts, type RaceDaySeed } from "./memoryRaceDay";
import { DEMO_ATHLETE_ID, DEMO_RACE_LINK, demoRaceDay } from "./demo";

// A fixed clock: the race is on 26 September 2027, so it is live on 1 September 2027.
const clock = Date.UTC(2027, 8, 1, 12);
const race: Race = {
  name: "Berlin Marathon",
  date: "2027-09-26",
  notes: "Start slow.",
  linkId: "link-live",
  shareFields: { notes: true, checkIns: true },
  commentsEnabled: true,
  active: true,
  deactivatesAt: raceDeactivationAt("2027-09-26"),
  createdAt: 1,
  updatedAt: 1,
};
const comments: RaceComment[] = [
  { id: "m1", authorName: "Sam", text: "Go", status: "visible", createdAt: 5 },
  { id: "m2", authorName: "Spam", text: "buy", status: "hidden", createdAt: 6 },
];
const seed = (overrides: Partial<RaceDaySeed> = {}): RaceDaySeed => ({
  athleteId: "a1",
  race,
  checkIns: [{ id: "c1", time: 1000, note: "10 km", source: "manual" }],
  comments,
  now: () => clock,
  ...overrides,
});

/** Collects every value a subscription reports. */
function collect<T>(subscribe: (cb: (value: T) => void) => () => void) {
  const values: T[] = [];
  const stop = subscribe((value) => values.push(value));
  return { values, stop };
}

describe("memory follower port", () => {
  it("shows the race and only the visible comments", async () => {
    const ports = createMemoryRaceDayPorts(seed());
    const view = await ports.follower.getPublic("link-live");
    expect(view.name).toBe("Berlin Marathon");
    expect(view.comments.map((c) => c.id)).toEqual(["m1"]);
    expect(JSON.stringify(view)).not.toContain("a1");
  });

  it("answers not-found for an unknown link, and for a race whose link has ended", async () => {
    const ports = createMemoryRaceDayPorts(seed({ now: () => raceDeactivationAt("2027-09-26") }));
    await expect(ports.follower.getPublic("link-live")).rejects.toMatchObject({ code: "not-found" });
    await expect(ports.follower.getPublic("nope")).rejects.toBeInstanceOf(RaceFollowerError);
  });

  it("answers not-found once the owner has switched the link off", async () => {
    const ports = createMemoryRaceDayPorts(seed({ race: { ...race, active: false } }));
    await expect(ports.follower.getPublic("link-live")).rejects.toMatchObject({ code: "not-found" });
  });

  it("posts a named comment on a live race, trimmed, and then shows it", async () => {
    const ports = createMemoryRaceDayPorts(seed());
    const posted = await ports.follower.postComment({ linkId: "link-live", authorName: " Jo ", text: " Good luck " });
    expect(posted.commentId).toBeTruthy();
    const view = await ports.follower.getPublic("link-live");
    expect(view.comments.map((c) => [c.authorName, c.text])).toContainEqual(["Jo", "Good luck"]);
  });

  it("refuses a comment when commenting is off, and says so", async () => {
    const ports = createMemoryRaceDayPorts(seed({ race: { ...race, commentsEnabled: false } }));
    await expect(ports.follower.postComment({ linkId: "link-live", authorName: "Jo", text: "hi" })).rejects.toMatchObject({ code: "comments-off" });
  });

  it("refuses an invalid comment", async () => {
    const ports = createMemoryRaceDayPorts(seed());
    await expect(ports.follower.postComment({ linkId: "link-live", authorName: " ", text: "hi" })).rejects.toMatchObject({ code: "invalid" });
  });

  it("can be told to rate limit, or to wait forever, for stories", async () => {
    const limited = createMemoryRaceDayPorts(seed({ followerPosts: "rate-limited" }));
    await expect(limited.follower.postComment({ linkId: "link-live", authorName: "Jo", text: "hi" })).rejects.toMatchObject({ code: "rate-limited" });
    const waiting = createMemoryRaceDayPorts(seed({ followerReads: "pending" }));
    const outcome = await Promise.race([waiting.follower.getPublic("link-live").then(() => "done"), Promise.resolve("still waiting")]);
    expect(outcome).toBe("still waiting");
  });
});

describe("memory owner port", () => {
  it("reads the owner's race, and nothing for another owner", async () => {
    const ports = createMemoryRaceDayPorts(seed());
    expect(await ports.race.get("a1")).toMatchObject({ name: "Berlin Marathon", linkId: "link-live" });
    expect(await ports.race.get("other")).toBeNull();
  });

  it("reads null when no race is saved yet", async () => {
    const ports = createMemoryRaceDayPorts(seed({ race: null, checkIns: [], comments: [] }));
    expect(await ports.race.get("a1")).toBeNull();
  });

  it("creates the race with a link that works until one month after it, and it is active", async () => {
    const ports = createMemoryRaceDayPorts(seed({ race: null }));
    const created = await ports.race.save({ name: "Ridge", date: "2027-10-10", shareFields: { notes: false, checkIns: false } });
    expect(created.active).toBe(true);
    expect(created.commentsEnabled).toBe(true);
    expect(created.linkId).toMatch(/^[0-9a-f-]{36}$/);
    expect(created.deactivatesAt).toBe(raceDeactivationAt("2027-10-10"));
    expect(await ports.race.get("a1")).toEqual(created);
  });

  it("updates the race and moves its end date with the race date", async () => {
    const ports = createMemoryRaceDayPorts(seed());
    const updated = await ports.race.save({ name: "Berlin", date: "2027-10-03", shareFields: { notes: false, checkIns: true }, active: false });
    expect(updated).toMatchObject({ name: "Berlin", active: false, linkId: "link-live", shareFields: { notes: false, checkIns: true } });
    expect(updated.deactivatesAt).toBe(raceDeactivationAt("2027-10-03"));
    expect(updated.notes).toBe("Start slow.");
  });

  it("clears the notes when they are saved blank", async () => {
    const ports = createMemoryRaceDayPorts(seed());
    const updated = await ports.race.save({ name: "Berlin", date: "2027-09-26", notes: "  ", shareFields: { notes: true, checkIns: true } });
    expect(updated).not.toHaveProperty("notes");
  });

  it("turns commenting off, and hides a comment without deleting it", async () => {
    const ports = createMemoryRaceDayPorts(seed());
    await ports.race.setCommenting(false);
    await expect(ports.follower.postComment({ linkId: "link-live", authorName: "Jo", text: "hi" })).rejects.toMatchObject({ code: "comments-off" });
    await ports.race.hideComment("m1", "hidden");
    const { values, stop } = collect<RaceComment[]>((cb) => ports.race.subscribeComments("a1", cb));
    expect(values[0].map((c) => [c.id, c.status])).toEqual([
      ["m1", "hidden"],
      ["m2", "hidden"],
    ]);
    stop();
  });

  it("adds a manual check-in with a source of manual, and lists it in time order", async () => {
    const ports = createMemoryRaceDayPorts(seed());
    await ports.race.addCheckIn("a1", { time: 500, note: "Earlier", place: "Mile 2" });
    const { values, stop } = collect<CheckIn[]>((cb) => ports.race.subscribeCheckIns("a1", cb));
    expect(values[0].map((c) => c.time)).toEqual([500, 1000]);
    expect(values[0][0]).toMatchObject({ source: "manual", place: "Mile 2" });
    stop();
  });

  it("refuses a check-in when there is no race yet", async () => {
    const ports = createMemoryRaceDayPorts(seed({ race: null }));
    await expect(ports.race.addCheckIn("a1", { time: 1, note: "x" })).rejects.toThrow(/no race/);
  });

  it("reports a read error to the subscriber when the owner reads are set to fail", () => {
    const ports = createMemoryRaceDayPorts(seed({ athleteReads: "error" }));
    let reported: Error | undefined;
    ports.race.subscribeCheckIns("a1", () => undefined, (error) => (reported = error));
    expect(reported?.message).toMatch(/could not be read/);
  });
});

describe("demo data", () => {
  it("has an active race with four check-ins and six comments, one of them hidden", async () => {
    const ports = createMemoryRaceDayPorts(demoRaceDay);
    const owner = await ports.race.get(DEMO_ATHLETE_ID);
    expect(owner?.active).toBe(true);
    const checkIns = collect<CheckIn[]>((cb) => ports.race.subscribeCheckIns(DEMO_ATHLETE_ID, cb));
    expect(checkIns.values[0]).toHaveLength(4);
    checkIns.stop();
    const comments = collect<RaceComment[]>((cb) => ports.race.subscribeComments(DEMO_ATHLETE_ID, cb));
    expect(comments.values[0]).toHaveLength(6);
    expect(comments.values[0].filter((c) => c.status === "hidden")).toHaveLength(1);
    comments.stop();
    const view = await ports.follower.getPublic(DEMO_RACE_LINK);
    expect(view.comments).toHaveLength(5);
  });
});
