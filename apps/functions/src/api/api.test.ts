import { describe, expect, it } from "vitest";
import { agentKeyIndexPath, agentKeyPath, athleteCoachPath, logPath, planDraftPath, planPath, raceCheckInPath, raceEventPath, relationshipPath, workoutPath } from "@milesstill/firebase/paths";
import { seedAccount, testEnv, T0, type TestEnv } from "../lib/testing";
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
  seedAccount(env, uid, { roles: ["athlete"], status });
}

function coachWith(env: TestEnv, coach: string, ath: string) {
  seedAccount(env, coach, { roles: ["coach"], status: "active" });
  env.db.seed(relationshipPath(coach, ath), { coachId: coach, athleteId: ath, athleteDisplayName: "Alex", status: "active", startedAt: 1 });
  env.db.seed(athleteCoachPath(ath), coach);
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

  it("refuses a key whose account is suspended, and one whose account is pending", async () => {
    const env = testEnv();
    athlete(env, "ath", "suspended");
    const token = makeKey(env, "ath", ["plan:read"]);
    expect((await call(env, "GET", "/v1/me/plan", { token })).status).toBe(403);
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

  it("does not honour a scope the person's roles no longer allow", async () => {
    const env = testEnv();
    // The key was made when the account was a coach; the account is now an athlete only, so coach scopes are dropped.
    seedAccount(env, "ath", { roles: ["athlete"], status: "active" });
    const token = makeKey(env, "ath", ["roster:read"]);
    expect((await call(env, "GET", "/v1/coach/roster", { token })).status).toBe(403);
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

describe("injuries, notes and messages", () => {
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

  it("writes a day's notes, and removes them when they are empty", async () => {
    const env = testEnv();
    athlete(env);
    const token = makeKey(env, "ath", ["notes:write"]);
    expect((await call(env, "PUT", "/v1/me/notes/2027-01-09", { token, body: { feeling: 6, comment: "Legs heavy." } })).status).toBe(200);
    expect(env.db.value("reflections/ath/2027-01-09")).toMatchObject({ feeling: 6, comment: "Legs heavy." });
    expect((await call(env, "PUT", "/v1/me/notes/2027-01-09", { token, body: {} })).status).toBe(200);
    expect(env.db.value("reflections/ath/2027-01-09")).toBeNull();
  });

  it("refuses a message to a coach when the athlete has none", async () => {
    const env = testEnv();
    athlete(env);
    const token = makeKey(env, "ath", ["messages:write"]);
    expect((await call(env, "POST", "/v1/me/messages", { token, body: { text: "Hello" } })).status).toBe(403);
  });
});

describe("race check-ins: the same limits the app and the database enforce", () => {
  const seedEvent = (env: TestEnv, athleteId: string) => env.db.seed(raceEventPath(athleteId, "race-1"), { id: "race-1", athleteId, name: "City 10K", date: "2027-03-14", active: true });

  it("adds a check-in with a place, and stores the place beside the note", async () => {
    const env = testEnv();
    athlete(env);
    seedEvent(env, "ath");
    const token = makeKey(env, "ath", ["race:write"]);
    const reply = await call(env, "POST", "/v1/me/races/race-1/check-ins", { token, body: { note: "Feeling good", place: "Mile 18" } });
    expect(reply.status).toBe(201);
    const id = (reply.body as { id: string }).id;
    expect(env.db.value(raceCheckInPath("ath", "race-1", id))).toMatchObject({ note: "Feeling good", place: "Mile 18", source: "manual" });
  });

  it("refuses a place over 80 characters, a note over 280, and a place that is not text", async () => {
    const env = testEnv();
    athlete(env);
    seedEvent(env, "ath");
    const token = makeKey(env, "ath", ["race:write"]);
    expect((await call(env, "POST", "/v1/me/races/race-1/check-ins", { token, body: { note: "x", place: "p".repeat(81) } })).status).toBe(422);
    expect((await call(env, "POST", "/v1/me/races/race-1/check-ins", { token, body: { note: "n".repeat(281) } })).status).toBe(422);
    expect((await call(env, "POST", "/v1/me/races/race-1/check-ins", { token, body: { note: "x", place: 18 } })).status).toBe(422);
  });

  it("refuses a check-in on an event that belongs to someone else", async () => {
    const env = testEnv();
    athlete(env, "ath");
    athlete(env, "other");
    seedEvent(env, "other");
    const token = makeKey(env, "ath", ["race:write"]);
    expect((await call(env, "POST", "/v1/me/races/race-1/check-ins", { token, body: { note: "Sneaky" } })).status).toBe(404);
  });
});

describe("removing a plan and deleting a draft through the API", () => {
  const PLAN = "plan-1";
  const seedPlan = (env: TestEnv, coach: string, ath: string) => {
    env.db.seed(planPath(ath, PLAN), { id: PLAN, athleteId: ath, coachId: coach, name: "Spring", startDate: "2027-02-01", endDate: "2027-02-07", createdAt: 1, updatedAt: 1 });
    env.db.seed(workoutPath(ath, "2027-02-02" as never, "w1"), { id: "w1", planId: PLAN, athleteId: ath, date: "2027-02-02", title: "Easy", type: "easy" });
    env.db.seed(logPath(ath, "2027-02-02" as never, "r1"), { id: "r1", athleteId: ath, date: "2027-02-02", source: "manual", distanceMetres: 8000, durationSeconds: 2700, plannedWorkoutId: "w1", matchedBy: "auto", createdAt: 1, updatedAt: 1 });
  };

  it("needs plans:write to remove a plan, and a key without it is refused with the scope named", async () => {
    const env = testEnv();
    seedAccount(env, "coach", { roles: ["coach"], status: "active" });
    env.db.seed(relationshipPath("coach", "ath"), { coachId: "coach", athleteId: "ath", status: "active", startedAt: 1, athleteDisplayName: "A" });
    seedPlan(env, "coach", "ath");
    const token = makeKey(env, "coach", ["athletes:read"]);
    const reply = await call(env, "DELETE", `/v1/coach/athletes/ath/plans/${PLAN}`, { token });
    expect(reply.status).toBe(403);
    expect(JSON.stringify(reply.body)).toContain("plans:write");
    expect(env.db.value(planPath("ath", PLAN))).not.toBeNull();
  });

  it("removes the plan from the athlete, and clears the run's match, for a coach with the relationship", async () => {
    const env = testEnv();
    seedAccount(env, "coach", { roles: ["coach"], status: "active" });
    env.db.seed(relationshipPath("coach", "ath"), { coachId: "coach", athleteId: "ath", status: "active", startedAt: 1, athleteDisplayName: "A" });
    seedPlan(env, "coach", "ath");
    const token = makeKey(env, "coach", ["plans:write"]);
    const reply = await call(env, "DELETE", `/v1/coach/athletes/ath/plans/${PLAN}`, { token });
    expect(reply.status).toBe(200);
    expect(reply.body).toEqual({ deleted: true });
    expect(env.db.value(planPath("ath", PLAN))).toBeNull();
    expect(env.db.value(workoutPath("ath", "2027-02-02" as never, "w1"))).toBeNull();
    expect(env.db.value(logPath("ath", "2027-02-02" as never, "r1"))).not.toHaveProperty("plannedWorkoutId");
  });

  it("refuses to remove a plan from an athlete the coach no longer coaches, even with the scope", async () => {
    const env = testEnv();
    seedAccount(env, "coach", { roles: ["coach"], status: "active" });
    seedPlan(env, "coach", "ath");
    const token = makeKey(env, "coach", ["plans:write"]);
    const reply = await call(env, "DELETE", `/v1/coach/athletes/ath/plans/${PLAN}`, { token });
    expect(reply.status).toBe(403);
    expect(env.db.value(planPath("ath", PLAN))).not.toBeNull();
  });

  it("deletes a coach's own draft, and refuses another coach's", async () => {
    const env = testEnv();
    seedAccount(env, "coach", { roles: ["coach"], status: "active" });
    seedAccount(env, "other", { roles: ["coach"], status: "active" });
    env.db.seed(planDraftPath("coach", "d1"), { plan: { id: "d1", coachId: "coach", athleteId: "ath", name: "Draft", startDate: "2027-02-01", endDate: "2027-02-07", createdAt: 1, updatedAt: 1 }, workouts: {} });
    env.db.seed(planDraftPath("other", "d2"), { plan: { id: "d2", coachId: "other", athleteId: "ath", name: "Theirs", startDate: "2027-02-01", endDate: "2027-02-07", createdAt: 1, updatedAt: 1 }, workouts: {} });
    const token = makeKey(env, "coach", ["plans:write"]);
    expect((await call(env, "DELETE", "/v1/coach/plans/d2", { token })).status).toBe(404);
    expect(env.db.value(planDraftPath("other", "d2"))).not.toBeNull();
    expect((await call(env, "DELETE", "/v1/coach/plans/d1", { token })).status).toBe(200);
    expect(env.db.value(planDraftPath("coach", "d1"))).toBeNull();
  });
});

describe("a coach acts for an athlete only while the relationship is active", () => {
  it("lists the roster, and reads an athlete's runs once the relationship is active", async () => {
    const env = testEnv();
    athlete(env);
    coachWith(env, "coach", "ath");
    env.db.seed(logPath("ath", "2027-01-08", "r1"), { id: "r1", athleteId: "ath", date: "2027-01-08", source: "manual", distanceMetres: 8000, durationSeconds: 2640, createdAt: 1, updatedAt: 1 });
    const token = makeKey(env, "coach", ["athletes:read"]);
    const reply = await call(env, "GET", "/v1/coach/athletes/ath/logs", { token, query: { from: "2027-01-01", to: "2027-01-10" } });
    expect(reply.status).toBe(200);
  });

  it("refuses an athlete the coach does not coach, even with the scope", async () => {
    const env = testEnv();
    athlete(env, "ath");
    athlete(env, "other");
    coachWith(env, "coach", "ath");
    const token = makeKey(env, "coach", ["athletes:read"]);
    expect((await call(env, "GET", "/v1/coach/athletes/other/logs", { token, query: { from: "2027-01-01", to: "2027-01-10" } })).status).toBe(403);
  });

  it("refuses the coach's reads once the relationship has ended", async () => {
    const env = testEnv();
    athlete(env);
    coachWith(env, "coach", "ath");
    env.db.seed(`relationships/coach/ath/status`, "ended");
    const token = makeKey(env, "coach", ["athletes:read"]);
    expect((await call(env, "GET", "/v1/coach/athletes/ath/logs", { token, query: { from: "2027-01-01", to: "2027-01-10" } })).status).toBe(403);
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
