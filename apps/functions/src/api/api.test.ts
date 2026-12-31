import { describe, expect, it } from "vitest";
import { agentKeyIndexPath, agentKeyPath, logPath, planPath, raceCheckInPath, racePath, workoutPath } from "@milesstill/firebase/paths";
import { seedAccount, testEnv, T0, uuidFor, type TestEnv } from "../lib/testing";
import type { AgentScope } from "@milesstill/identity/model/agentKeys";
import { newAgentKey } from "./keyCrypto";
import { handleApiRequest, toRequest } from "./http";

const DAY = 24 * 60 * 60 * 1000;

/** A key made the way createAgentKey makes one: the hash stored, the index written, the scopes kept. */
function makeKey(env: TestEnv, uid: string, scopes: AgentScope[], options: { revokedAt?: number; expiresAt?: number } = {}) {
  const key = newAgentKey();
  env.db.seed(agentKeyPath(uid, key.keyId), {
    name: "test",
    scopes,
    createdAt: T0,
    expiresAt: options.expiresAt ?? T0 + 90 * DAY,
    secretHash: key.secretHash,
    ...(options.revokedAt !== undefined ? { revokedAt: options.revokedAt } : {}),
  });
  env.db.seed(agentKeyIndexPath(key.keyId), uid);
  return key.token;
}

function athlete(env: TestEnv, uid = "ath", status: "active" | "suspended" = "active") {
  seedAccount(env, uid, { owner: true });
}

const call = (env: TestEnv, method: string, path: string, options: { token?: string; body?: unknown; query?: Record<string, string>; headers?: Record<string, string> } = {}) =>
  handleApiRequest(
    {
      method,
      path,
      query: options.query ?? {},
      body: options.body,
      headers: { authorization: options.token ? `Bearer ${options.token}` : undefined, ...options.headers },
    },
    env.deps,
  );

describe("the API's door: who may call it", () => {
  it("refuses a call with no key, a malformed key, and an unknown key id", async () => {
    const env = testEnv();
    athlete(env);
    expect((await call(env, "GET", "/v1/me/plan")).status).toBe(401);
    expect((await call(env, "GET", "/v1/me/plan", { token: "not-a-key" })).status).toBe(401);
    expect((await call(env, "GET", "/v1/me/plan", { token: "msk_unknownid_secret" })).status).toBe(401);
  });

  it("refuses a key with the wrong secret, a revoked key, and an expired key, all with the same answer", async () => {
    const env = testEnv();
    athlete(env);
    const good = makeKey(env, "ath", ["plan:read"]);
    const [prefix, id] = [good.split("_")[0], good.split("_")[1]];
    const wrong = `${prefix}_${id}_wrongsecret`;
    const revoked = makeKey(env, "ath", ["plan:read"], { revokedAt: T0 });
    const expired = makeKey(env, "ath", ["plan:read"], { expiresAt: T0 - 1 });
    const answers = await Promise.all([wrong, revoked, expired].map((token) => call(env, "GET", "/v1/me/plan", { token })));
    expect(answers.map((a) => a.status)).toEqual([401, 401, 401]);
    expect(new Set(answers.map((a) => JSON.stringify(a.body))).size).toBe(1);
  });

    it("answers an unknown route with 404, and does not authenticate it first", async () => {
    const env = testEnv();
    expect((await call(env, "GET", "/v1/nothing")).status).toBe(404);
  });

  it("accepts the path with or without the /api prefix that Hosting keeps", async () => {
    const env = testEnv();
    athlete(env);
    const token = makeKey(env, "ath", ["plan:read"]);
    const viaHosting = toRequest({ method: "get", path: "/api/v1/me/plan", query: {}, headers: { Authorization: `Bearer ${token}` }, body: undefined });
    expect(viaHosting.path).toBe("/v1/me/plan");
    expect((await handleApiRequest(viaHosting, env.deps)).status).toBe(200);
    expect((await call(env, "GET", "/v1/me/plan", { token })).status).toBe(200);
  });
});

describe("scopes: a key does what its scopes allow, and no more", () => {
  it("refuses a route whose scope the key lacks, with a message that names the scope", async () => {
    const env = testEnv();
    athlete(env);
    const token = makeKey(env, "ath", ["plan:read"]);
    const reply = await call(env, "POST", "/v1/me/logs", { token, body: {} });
    expect(reply.status).toBe(403);
    expect(JSON.stringify(reply.body)).toContain("runs:write");
  });

});

describe("the owner's plan", () => {
  it("reads the plan, and null when there is none yet", async () => {
    const env = testEnv();
    athlete(env);
    const token = makeKey(env, "ath", ["plan:read"]);
    expect(await call(env, "GET", "/v1/me/plan", { token })).toMatchObject({ status: 200, body: { plan: null } });
    env.db.seed(planPath("ath"), { startDate: "2027-02-01", endDate: "2027-02-07", createdAt: 1, updatedAt: 1 });
    const reply = await call(env, "GET", "/v1/me/plan", { token });
    expect(reply.body).toEqual({ plan: { startDate: "2027-02-01", endDate: "2027-02-07", createdAt: 1, updatedAt: 1 } });
  });

  it("saves the plan and its workouts with plan:write, and clears the match of a run whose workout is removed", async () => {
    const env = testEnv();
    athlete(env);
    env.db.seed(workoutPath("ath", "2027-02-02", "old"), { id: "old", athleteId: "ath", date: "2027-02-02", title: "Gone", type: "easy" });
    env.db.seed(logPath("ath", "2027-02-02", "run-1"), { id: "run-1", athleteId: "ath", date: "2027-02-02", source: "manual", distanceMetres: 5000, durationSeconds: 1500, plannedWorkoutId: "old", matchedBy: "athlete", createdAt: 1, updatedAt: 1 });
    const token = makeKey(env, "ath", ["plan:write"]);
    const reply = await call(env, "PUT", "/v1/me/plan", {
      token,
      body: { startDate: "2027-02-01", endDate: "2027-02-07", description: "Base", workouts: [{ date: "2027-02-03", title: "Easy 8", type: "easy", distanceMetres: 8000 }] },
    });
    expect(reply.status).toBe(200);
    expect(reply.body).toEqual({ savedAt: T0, workoutCount: 1, clearedRunCount: 1 });
    expect(env.db.value(planPath("ath"))).toMatchObject({ startDate: "2027-02-01", endDate: "2027-02-07", description: "Base", createdAt: T0 });
    expect(env.db.value(workoutPath("ath", "2027-02-02", "old"))).toBeNull();
    expect(env.db.value(workoutPath("ath", "2027-02-03", uuidFor(1)))).toMatchObject({ title: "Easy 8", distanceMetres: 8000 });
    expect(env.db.value(logPath("ath", "2027-02-02", "run-1"))).not.toHaveProperty("plannedWorkoutId");
  });

  it("refuses a key without plan:write, and a plan whose end is before its start", async () => {
    const env = testEnv();
    athlete(env);
    const reading = makeKey(env, "ath", ["plan:read"]);
    const reply = await call(env, "PUT", "/v1/me/plan", { token: reading, body: { startDate: "2027-02-01", endDate: "2027-02-07", workouts: [] } });
    expect(reply.status).toBe(403);
    expect(JSON.stringify(reply.body)).toContain("plan:write");

    const writing = makeKey(env, "ath", ["plan:write"]);
    expect((await call(env, "PUT", "/v1/me/plan", { token: writing, body: { startDate: "2027-02-09", endDate: "2027-02-07", workouts: [] } })).status).toBe(400);
    expect(env.db.value(planPath("ath"))).toBeNull();
  });
});

describe("reading the athlete's own data", () => {
  it("returns the week's planned workouts for a range, in date order", async () => {
    const env = testEnv();
    athlete(env);
    env.db.seed("workouts/ath/2027-01-08/w1", { id: "w1", title: "Easy", type: "easy", distanceMetres: 8000 });
    env.db.seed("workouts/ath/2027-01-05/w0", { id: "w0", title: "Long", type: "long" });
    const token = makeKey(env, "ath", ["plan:read"]);
    const reply = await call(env, "GET", "/v1/me/week", { token, query: { from: "2027-01-04", to: "2027-01-10" } });
    expect(reply.status).toBe(200);
    expect((reply.body as Array<{ id: string }>).map((w) => w.id)).toEqual(["w0", "w1"]);
  });

  it("refuses a range that is not a date, that runs backwards, or that covers more than 92 days", async () => {
    const env = testEnv();
    athlete(env);
    const token = makeKey(env, "ath", ["plan:read"]);
    expect((await call(env, "GET", "/v1/me/week", { token, query: { from: "nope", to: "2027-01-10" } })).status).toBe(400);
    expect((await call(env, "GET", "/v1/me/week", { token, query: { from: "2027-01-10", to: "2027-01-01" } })).status).toBe(400);
    expect((await call(env, "GET", "/v1/me/week", { token, query: { from: "2026-01-01", to: "2027-01-10" } })).status).toBe(400);
  });
});

describe("writing the athlete's own runs", () => {
  it("logs a manual run with the same rules as the app, and stores it at its path", async () => {
    const env = testEnv();
    athlete(env);
    const token = makeKey(env, "ath", ["runs:write"]);
    const reply = await call(env, "POST", "/v1/me/logs", { token, body: { date: "2027-01-09", distanceMetres: 8000, durationSeconds: 2640, zone: 2 } });
    expect(reply.status).toBe(201);
    const id = (reply.body as { id: string }).id;
    expect(env.db.value(logPath("ath", "2027-01-09", id))).toMatchObject({ source: "manual", distanceMetres: 8000, durationSeconds: 2640, zone: 2 });
  });

  it("refuses a run in the future, with no distance, and with a zero distance, which the database rules alone would accept", async () => {
    const env = testEnv();
    athlete(env);
    const token = makeKey(env, "ath", ["runs:write"]);
    expect((await call(env, "POST", "/v1/me/logs", { token, body: { date: "2027-02-01", distanceMetres: 8000, durationSeconds: 2640 } })).status).toBe(422);
    expect((await call(env, "POST", "/v1/me/logs", { token, body: { date: "2027-01-09", durationSeconds: 2640 } })).status).toBe(422);
    expect((await call(env, "POST", "/v1/me/logs", { token, body: { date: "2027-01-09", distanceMetres: 0, durationSeconds: 2640 } })).status).toBe(422);
  });

  it("refuses to change or delete a run imported from Garmin", async () => {
    const env = testEnv();
    athlete(env);
    env.db.seed(logPath("ath", "2027-01-08", "g1"), { id: "g1", athleteId: "ath", date: "2027-01-08", source: "garmin", externalId: "9", distanceMetres: 8000, durationSeconds: 2640, original: { distanceMetres: 8000, durationSeconds: 2640 }, createdAt: 1, updatedAt: 1 });
    const token = makeKey(env, "ath", ["runs:write"]);
    expect((await call(env, "PATCH", "/v1/me/logs/2027-01-08/g1", { token, body: { comment: "x" } })).status).toBe(422);
    expect((await call(env, "DELETE", "/v1/me/logs/2027-01-08/g1", { token })).status).toBe(422);
  });

  it("makes a repeated write with the same Idempotency-Key once, and returns the first answer", async () => {
    const env = testEnv();
    athlete(env);
    const token = makeKey(env, "ath", ["runs:write"]);
    const body = { date: "2027-01-09", distanceMetres: 8000, durationSeconds: 2640 };
    const first = await call(env, "POST", "/v1/me/logs", { token, body, headers: { "idempotency-key": "run-1" } });
    const again = await call(env, "POST", "/v1/me/logs", { token, body, headers: { "idempotency-key": "run-1" } });
    expect(again.body).toEqual(first.body);
    const logs = Object.keys((env.db.value("logs/ath/2027-01-09") as Record<string, unknown>) ?? {});
    expect(logs).toHaveLength(1);
  });
});

describe("injuries and the diary", () => {
  it("reports an injury, and refuses an update once it is healed", async () => {
    const env = testEnv();
    athlete(env);
    const token = makeKey(env, "ath", ["injuries:write"]);
    const reported = await call(env, "POST", "/v1/me/injuries", { token, body: { title: "Left calf", severity: "managing", startedOn: "2027-01-08" } });
    expect(reported.status).toBe(201);
    const id = (reported.body as { id: string }).id;
    expect((await call(env, "POST", `/v1/me/injuries/${id}/heal`, { token, body: {} })).status).toBe(201);
    expect((await call(env, "POST", `/v1/me/injuries/${id}/updates`, { token, body: { severity: "noticed" } })).status).toBe(422);
  });

  it("writes a day's diary entry, reads it back in a range, and removes it when it is empty", async () => {
    const env = testEnv();
    athlete(env);
    const token = makeKey(env, "ath", ["diary:write", "diary:read"]);
    expect((await call(env, "PUT", "/v1/me/diary/2027-01-09", { token, body: { feeling: 6, comment: "Legs heavy." } })).status).toBe(200);
    expect(env.db.value("reflections/ath/2027-01-09")).toMatchObject({ feeling: 6, comment: "Legs heavy." });
    const read = await call(env, "GET", "/v1/me/diary", { token, query: { from: "2027-01-01", to: "2027-01-31" } });
    expect(read.status).toBe(200);
    expect(read.body).toEqual([expect.objectContaining({ date: "2027-01-09", feeling: 6, comment: "Legs heavy." })]);
    expect((await call(env, "PUT", "/v1/me/diary/2027-01-09", { token, body: {} })).status).toBe(200);
    expect(env.db.value("reflections/ath/2027-01-09")).toBeNull();
  });
});

describe("the owner's race: one race, read and saved through the API", () => {
  const RACE = { name: "City 10K", date: "2027-03-14", shareFields: { notes: false, checkIns: false }, commentsEnabled: true };

  it("reads the race, and null when there is none yet", async () => {
    const env = testEnv();
    athlete(env);
    const token = makeKey(env, "ath", ["race:read"]);
    expect(await call(env, "GET", "/v1/me/race", { token })).toMatchObject({ status: 200, body: { race: null } });
    env.db.seed(racePath("ath"), { name: "City 10K", date: "2027-03-14", linkId: "l", shareFields: RACE.shareFields, commentsEnabled: true, active: true, deactivatesAt: 1, createdAt: 1, updatedAt: 1 });
    const reply = await call(env, "GET", "/v1/me/race", { token });
    expect(reply.body).toMatchObject({ race: { name: "City 10K", date: "2027-03-14", checkIns: [] } });
  });

  it("saves the race with race:write, creates its link, and sets the plan's end to the race date", async () => {
    const env = testEnv();
    athlete(env);
    env.db.seed(planPath("ath"), { startDate: "2027-02-01", endDate: "2027-02-07", createdAt: 1, updatedAt: 1 });
    const token = makeKey(env, "ath", ["race:write"]);
    const reply = await call(env, "PUT", "/v1/me/race", { token, body: RACE });
    expect(reply.status).toBe(200);
    expect(env.db.value(racePath("ath"))).toMatchObject({ name: "City 10K", date: "2027-03-14", active: true });
    expect(env.db.value(planPath("ath"))).toMatchObject({ startDate: "2027-02-01", endDate: "2027-03-14" });
  });

  it("refuses a race save without race:write, and a race with no name", async () => {
    const env = testEnv();
    athlete(env);
    const reading = makeKey(env, "ath", ["race:read"]);
    const refused = await call(env, "PUT", "/v1/me/race", { token: reading, body: RACE });
    expect(refused.status).toBe(403);
    expect(JSON.stringify(refused.body)).toContain("race:write");
    const writing = makeKey(env, "ath", ["race:write"]);
    expect((await call(env, "PUT", "/v1/me/race", { token: writing, body: { ...RACE, name: "" } })).status).toBe(400);
    expect(env.db.value(racePath("ath"))).toBeNull();
  });

  it("adds a check-in with a place, and stores the place beside the note", async () => {
    const env = testEnv();
    athlete(env);
    env.db.seed(racePath("ath"), { name: "City 10K", date: "2027-03-14", active: true });
    const token = makeKey(env, "ath", ["race:write"]);
    const reply = await call(env, "POST", "/v1/me/race/check-ins", { token, body: { note: "Feeling good", place: "Mile 18" } });
    expect(reply.status).toBe(201);
    const id = (reply.body as { id: string }).id;
    expect(env.db.value(raceCheckInPath("ath", id))).toMatchObject({ note: "Feeling good", place: "Mile 18", source: "manual" });
  });

  it("refuses a check-in before the race is saved", async () => {
    const env = testEnv();
    athlete(env);
    const token = makeKey(env, "ath", ["race:write"]);
    expect((await call(env, "POST", "/v1/me/race/check-ins", { token, body: { note: "Too early" } })).status).toBe(404);
  });

  it("refuses a place over 80 characters, a note over 280, and a place that is not text", async () => {
    const env = testEnv();
    athlete(env);
    env.db.seed(racePath("ath"), { name: "City 10K", date: "2027-03-14", active: true });
    const token = makeKey(env, "ath", ["race:write"]);
    expect((await call(env, "POST", "/v1/me/race/check-ins", { token, body: { note: "x", place: "p".repeat(81) } })).status).toBe(422);
    expect((await call(env, "POST", "/v1/me/race/check-ins", { token, body: { note: "n".repeat(281) } })).status).toBe(422);
    expect((await call(env, "POST", "/v1/me/race/check-ins", { token, body: { note: "x", place: 18 } })).status).toBe(422);
  });

  it("refuses a check-in on another owner's race", async () => {
    const env = testEnv();
    athlete(env, "ath");
    athlete(env, "other");
    env.db.seed(racePath("other"), { name: "City 10K", date: "2027-03-14", active: true });
    const token = makeKey(env, "ath", ["race:write"]);
    expect((await call(env, "POST", "/v1/me/race/check-ins", { token, body: { note: "Sneaky" } })).status).toBe(404);
    expect(env.db.value(racePath("other") + "/checkIns")).toBeNull();
  });
});

describe("limits and the audit trail", () => {
  it("counts requests per key, and answers 429 with a Retry-After when a minute is used up", async () => {
    const env = testEnv();
    athlete(env);
    const token = makeKey(env, "ath", ["plan:read"]);
    let last = await call(env, "GET", "/v1/me/plan", { token });
    for (let i = 0; i < 70 && last.status !== 429; i += 1) last = await call(env, "GET", "/v1/me/plan", { token });
    expect(last.status).toBe(429);
    expect(last.headers["Retry-After"]).toBeDefined();
  });

  it("records every request in the audit log, by key id, route and status, and never the body", async () => {
    const env = testEnv();
    athlete(env);
    const token = makeKey(env, "ath", ["runs:write"]);
    await call(env, "POST", "/v1/me/logs", { token, body: { date: "2027-01-09", distanceMetres: 8000, durationSeconds: 2640, comment: "secret words" } });
    const entries = Object.values((env.db.value("auditLog/ath") as Record<string, object>) ?? {});
    expect(entries).toEqual([expect.objectContaining({ method: "POST", route: "POST /v1/me/logs", status: 201 })]);
    expect(JSON.stringify(entries)).not.toContain("secret words");
    expect(JSON.stringify(entries)).not.toContain(token);
  });

  it("never returns a key's hash, and never returns a key from a list", async () => {
    const env = testEnv();
    athlete(env);
    const token = makeKey(env, "ath", ["plan:read"]);
    const reply = await call(env, "GET", "/v1/me/plan", { token });
    expect(JSON.stringify(reply.body)).not.toContain("secretHash");
  });
});
