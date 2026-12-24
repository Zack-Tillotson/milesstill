import { describe, expect, it } from "vitest";
import { garminStatusPath, privateGarminPath } from "@milesstill/firebase/paths";
import { sealGarminKey } from "../lib/garminCrypto";
import { fakeGarminFetch, loadActivityFixture, seedAccount, testEnv, type FakeActivity, type TestEnv } from "../lib/testing";
import { importAthleteRuns } from "./importAthlete";
import type { Deps } from "../lib/deps";
import type { FetchLike } from "@milesstill/garmin/client";

const NOW = Date.UTC(2026, 11, 20, 12);
const KEY = "garmin-personal-key-SECRET-123";
const NO_SLEEP = { sleep: async () => {} };

type Setup = { env: TestEnv; deps: Deps; calls: { url: string }[] };

async function setup(options: { wrap?: (fetch: FetchLike) => FetchLike; activities?: FakeActivity[]; token?: (apiKey: string) => Response; search?: () => Response; state?: string; storeKey?: boolean; status?: Record<string, unknown> } = {}): Promise<Setup> {
  const activities = options.activities ?? (await loadActivityFixture());
  const fake = fakeGarminFetch({ activities, token: options.token, search: options.search });
  const env = testEnv(NOW, { garminFetch: options.wrap ? options.wrap(fake.fetch) : fake.fetch });
  seedAccount(env, "ath", { roles: ["athlete"], status: "active" });
  if (options.storeKey !== false) {
    const sealed = sealGarminKey(KEY, "ath", env.deps.garminDataKey());
    env.db.seed(privateGarminPath("ath"), { athleteId: "ath", version: 1, ...sealed, createdAt: NOW, updatedAt: NOW });
  }
  env.db.seed(garminStatusPath("ath"), options.status ?? { athleteId: "ath", state: options.state ?? "connected" });
  return { env, deps: env.deps, calls: fake.calls };
}

const runAt = (deps: Deps, options?: { retry?: typeof NO_SLEEP }) => importAthleteRuns(deps, "ath", options);

describe("importAthleteRuns", () => {
  it("writes a Garmin log for each running activity, records the import time, and notifies the athlete", async () => {
    const { env, deps, calls } = await setup();
    const result = await runAt(deps);

    expect(result).toEqual({ result: "imported", created: 4, updated: 0 });
    expect(env.db.value("logs/ath/2026-12-18")).toBeTruthy();
    const logs = Object.values(env.db.value("logs/ath") as Record<string, Record<string, { source: string; externalId: string }>>).flatMap((day) => Object.values(day));
    expect(logs.map((log) => log.externalId).sort()).toEqual(["21000000001", "21000000003", "21000000004", "21000000005"]);
    expect(logs.every((log) => log.source === "garmin")).toBe(true);

    expect(env.db.value(garminStatusPath("ath"))).toEqual({ athleteId: "ath", state: "connected", lastImportAt: NOW });
    const notifications = Object.values(env.db.value("notifications/ath") as Record<string, { kind: string; title: string; link: string }>);
    expect(notifications).toEqual([expect.objectContaining({ kind: "import", title: "4 runs were imported from Garmin", link: "/app/" })]);

    // The key is only ever in the Authorization header, never in a URL.
    expect(calls.some((call) => call.url.includes(KEY))).toBe(false);
    expect(JSON.stringify(env.db.value(garminStatusPath("ath")))).not.toContain(KEY);
  });

  it("a repeat run adds nothing and writes nothing when Garmin has not changed", async () => {
    const { env, deps } = await setup();
    await runAt(deps);
    const logsAfterFirst = JSON.stringify(env.db.value("logs/ath"));
    const notificationCount = Object.keys(env.db.value("notifications/ath") ?? {}).length;

    env.setNow(NOW + 3_600_000);
    const again = await runAt(deps);

    expect(again).toEqual({ result: "imported", created: 0, updated: 0 });
    expect(JSON.stringify(env.db.value("logs/ath"))).toBe(logsAfterFirst);
    expect(Object.keys(env.db.value("notifications/ath") ?? {})).toHaveLength(notificationCount);
  });

  it("a 401 from the token call moves the connection to needs-reconnect, with a safe reason", async () => {
    const { env, deps } = await setup({ token: () => new Response("denied", { status: 401 }) });
    const result = await runAt(deps, { retry: NO_SLEEP });

    expect(result).toEqual({ result: "needs-reconnect" });
    expect(env.db.value(garminStatusPath("ath"))).toEqual({
      athleteId: "ath",
      state: "needs-reconnect",
      lastFailureAt: NOW,
      lastFailureReason: "Garmin rejected the key. Connect Garmin again with a new key.",
    });
    expect(env.db.value("logs/ath")).toBeNull();
  });

  it("a rate limit leaves the status alone and records no failure", async () => {
    const { env, deps } = await setup({ search: () => new Response("slow down", { status: 429, headers: { "retry-after": "1" } }) });
    const result = await runAt(deps, { retry: NO_SLEEP });

    expect(result).toEqual({ result: "rate-limited" });
    expect(env.db.value(garminStatusPath("ath"))).toEqual({ athleteId: "ath", state: "connected" });
  });

  it("a network failure is recorded, and the connection stays connected", async () => {
    const { env, deps } = await setup({
      token: () => {
        throw new TypeError("socket hang up with the key in it");
      },
    });
    const result = await runAt(deps, { retry: NO_SLEEP });

    expect(result).toEqual({ result: "failed" });
    const status = env.db.value(garminStatusPath("ath"));
    expect(status).toMatchObject({ state: "connected", lastFailureReason: "Garmin could not be reached. The import will try again in an hour." });
    expect(JSON.stringify(status)).not.toContain("socket");
  });

  it("a server error is recorded with its status number only", async () => {
    const { env, deps } = await setup({ search: () => new Response("<html>internal details</html>", { status: 500 }) });
    const result = await runAt(deps, { retry: NO_SLEEP });

    expect(result).toEqual({ result: "failed" });
    const status = env.db.value(garminStatusPath("ath"));
    expect(status).toMatchObject({ state: "connected", lastFailureReason: "Garmin answered with HTTP 500. The import will try again in an hour." });
    expect(JSON.stringify(status)).not.toContain("internal details");
  });

  it("a stored key that is missing needs a reconnect", async () => {
    const { env, deps } = await setup({ storeKey: false });
    expect(await runAt(deps)).toEqual({ result: "needs-reconnect" });
    expect(env.db.value(garminStatusPath("ath"))).toMatchObject({ state: "needs-reconnect", lastFailureReason: expect.stringContaining("could not be read") });
  });

  it("a stored key that does not decrypt needs a reconnect", async () => {
    const { env, deps } = await setup();
    const record = env.db.value(privateGarminPath("ath"));
    env.db.seed(privateGarminPath("ath"), { ...record, authTag: Buffer.alloc(16).toString("base64") });
    expect(await runAt(deps)).toEqual({ result: "needs-reconnect" });
  });

  it("skips an account that is not connected, without calling Garmin", async () => {
    const { deps, calls } = await setup({ state: "disconnected" });
    expect(await runAt(deps)).toEqual({ result: "skipped" });
    expect(calls).toHaveLength(0);
  });

  it("a success clears the last failure", async () => {
    const { env, deps } = await setup({
      status: { athleteId: "ath", state: "connected", lastFailureAt: 5, lastFailureReason: "old" },
    });
    await runAt(deps);
    expect(env.db.value(garminStatusPath("ath"))).toEqual({ athleteId: "ath", state: "connected", lastImportAt: NOW });
  });

  it("the window starts two days before the last import, so a run Garmin finished late is picked up", async () => {
    const { env, deps, calls } = await setup({ status: { athleteId: "ath", state: "connected", lastImportAt: Date.UTC(2026, 11, 18, 9) } });
    await runAt(deps);
    const search = calls.find((call) => call.url.includes("/activities/search/activities"));
    expect(new URL(search?.url ?? "").searchParams.get("startDate")).toBe("2026-12-16");
    expect(new URL(search?.url ?? "").searchParams.get("endDate")).toBe("2026-12-21");
    expect(env.db.value("logs/ath/2026-12-16")).toBeTruthy();
  });
});

describe("importAthleteRuns and a run logged by hand", () => {
  it("takes over the run the athlete logged for the same workout, keeping their figures and comment, and does not notify for it", async () => {
    const { env, deps } = await setup();
    env.db.seed("workouts/ath/2026-12-18/w-easy", { id: "w-easy", planId: "p", athleteId: "ath", date: "2026-12-18", title: "Easy", type: "easy", distanceMetres: 10000 });
    env.db.seed("logs/ath/2026-12-18/manual-1", {
      id: "manual-1", athleteId: "ath", date: "2026-12-18", source: "manual", plannedWorkoutId: "w-easy", matchedBy: "athlete",
      distanceMetres: 9500, durationSeconds: 3100, comment: "Felt good.", createdAt: 1, updatedAt: 1,
    });

    const result = await runAt(deps);

    expect(result).toEqual({ result: "imported", created: 3, updated: 1 });
    const taken = env.db.value("logs/ath/2026-12-18/manual-1");
    expect(taken).toMatchObject({ id: "manual-1", source: "garmin", distanceMetres: 9500, comment: "Felt good.", plannedWorkoutId: "w-easy" });
    expect(taken.externalId).toBeTruthy();
    expect(taken.original.distanceMetres).toBeGreaterThan(10000);
    // The athlete already has that run, so only the other three are announced.
    const notes = Object.values(env.db.value("notifications/ath") as Record<string, { title: string }>);
    expect(notes).toEqual([expect.objectContaining({ title: "3 runs were imported from Garmin" })]);
    // A second run changes nothing: the log is known by its Garmin id now.
    env.setNow(NOW + 3_600_000);
    expect(await runAt(deps)).toEqual({ result: "imported", created: 0, updated: 0 });
  });
});


describe("importAthleteRuns with strength sessions (D-123)", () => {
  const lift = (id: number, day: string, over: Record<string, unknown> = {}): FakeActivity => ({
    activityId: id,
    activityName: "Full body",
    startTimeLocal: `${day} 18:00:00`,
    startTimeGMT: `${day} 18:00:00`,
    activityType: { typeKey: "strength_training" },
    duration: 2640,
    calories: 310,
    averageHR: 118,
    totalSets: 24,
    totalReps: 240,
    ...over,
  });

  it("writes a strength session to strengthSessions, never to logs, and leaves the run count alone", async () => {
    const fixture = await loadActivityFixture();
    const { env, deps } = await setup({ activities: [...fixture, lift(21000000099, "2026-12-18")] });
    const result = await runAt(deps);

    expect(result).toEqual({ result: "imported", created: 4, updated: 0 });
    const sessions = Object.values(env.db.value("strengthSessions/ath/2026-12-18") as Record<string, { source: string; externalId: string; durationSeconds: number }>);
    expect(sessions).toEqual([expect.objectContaining({ source: "garmin", externalId: "21000000099", durationSeconds: 2640 })]);
    const logs = Object.values(env.db.value("logs/ath") as Record<string, Record<string, { externalId: string }>>).flatMap((d) => Object.values(d));
    expect(logs.map((l) => l.externalId)).not.toContain("21000000099");
  });

  it("does not notify about a strength session, only about runs", async () => {
    const { env, deps } = await setup({ activities: [lift(21000000099, "2026-12-18")] });
    await runAt(deps);
    expect(env.db.value("notifications/ath")).toBeFalsy();
  });

  it("a repeat import adds no second session and writes nothing when Garmin has not changed", async () => {
    const { env, deps } = await setup({ activities: [lift(21000000099, "2026-12-18")] });
    await runAt(deps);
    const first = JSON.stringify(env.db.value("strengthSessions/ath"));
    env.setNow(NOW + 3_600_000);
    await runAt(deps);
    expect(JSON.stringify(env.db.value("strengthSessions/ath"))).toBe(first);
  });

  it("updates a session when Garmin changes it", async () => {
    const first = await setup({ activities: [lift(21000000099, "2026-12-18")] });
    await runAt(first.deps);
    const second = fakeGarminFetch({ activities: [lift(21000000099, "2026-12-18", { duration: 3300 })] });
    first.env.deps.garmin = (await import("@milesstill/garmin/client")).createGarminClient({ fetch: second.fetch });
    first.env.setNow(NOW + 3_600_000);
    await runAt(first.deps);
    const [session] = Object.values(first.env.db.value("strengthSessions/ath/2026-12-18") as Record<string, { durationSeconds: number }>);
    expect(session.durationSeconds).toBe(3300);
  });
});

describe("a failing strength search never stops the runs (D-123, OQ-28)", () => {
  // The strength search is the part not confirmed against a live account: Garmin may refuse the parent type.
  const refuseStrength = (fetch: FetchLike): FetchLike => async (url, init) =>
    url.includes("activityType=fitness_equipment") ? new Response("bad request", { status: 400 }) : fetch(url, init);

  it("still imports the runs, and records a successful import, when the strength search is refused", async () => {
    const { env, deps } = await setup({ wrap: refuseStrength });
    const result = await runAt(deps);
    expect(result).toEqual({ result: "imported", created: 4, updated: 0 });
    expect(env.db.value("strengthSessions/ath")).toBeFalsy();
    expect(env.db.value(garminStatusPath("ath"))).toMatchObject({ state: "connected", lastImportAt: NOW });
  });
});
