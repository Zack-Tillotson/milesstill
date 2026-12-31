// Run with: node --test .claude/skills/miles-still/scripts/miles-still.test.mjs
import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { readFileSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { COMMANDS, UsageError, baseUrlFrom, buildRequest, distanceMetres, keyFrom, parseArgs, parseDuration, readEnvFile, run } from "./miles-still.mjs";

const KEY = "msk_0123456789abcdef_secretsecret";
const ENV = { MILES_STILL_KEY: KEY };

/** A fetch that records the call and answers with the given status and body. */
function fakeFetch(status = 200, body = { ok: true }, headers = {}) {
  const calls = [];
  const impl = async (url, init) => {
    calls.push({ url: String(url), ...init });
    return { status, text: async () => (typeof body === "string" ? body : JSON.stringify(body)), headers: { get: (name) => headers[name.toLowerCase()] } };
  };
  return { impl, calls };
}

describe("parsing", () => {
  it("reads flags with a value, with =, and the boolean --yes", () => {
    assert.deepEqual(parseArgs(["log-run", "2027-03-10", "--km", "8", "--zone=2", "--yes"]), {
      positional: ["log-run", "2027-03-10"],
      flags: { km: "8", zone: "2", yes: true },
    });
  });

  it("refuses a flag with no value", () => {
    assert.throws(() => parseArgs(["--km"]), UsageError);
  });

  it("reads durations as minutes and seconds, hours, or plain seconds", () => {
    assert.equal(parseDuration("44:00"), 2640);
    assert.equal(parseDuration("1:05:30"), 3930);
    assert.equal(parseDuration("2700"), 2700);
  });

  it("refuses a duration that is not one", () => {
    for (const bad of ["", "abc", "10:75", "1:2:3:4", "-5", undefined]) assert.throws(() => parseDuration(bad), UsageError, String(bad));
  });

  it("converts the one distance given to meters, and refuses none, two, zero, or a word", () => {
    assert.equal(distanceMetres({ km: "8" }), 8000);
    assert.equal(distanceMetres({ mi: "5" }), 8047);
    assert.equal(distanceMetres({ meters: "400" }), 400);
    assert.equal(distanceMetres({ "goal-km": "10" }, "goal-"), 10000);
    assert.throws(() => distanceMetres({}), UsageError);
    assert.throws(() => distanceMetres({ km: "8", mi: "5" }), UsageError);
    assert.throws(() => distanceMetres({ km: "0" }), UsageError);
    assert.throws(() => distanceMetres({ km: "far" }), UsageError);
  });
});

describe("building a request", () => {
  it("builds a run log in meters and seconds", () => {
    const request = buildRequest(["log-run", "2027-03-10", "--mi", "5", "--duration", "40:00", "--zone", "2", "--feeling", "7", "--comment", "Felt easy"]);
    assert.equal(request.method, "POST");
    assert.equal(request.path, "/v1/me/logs");
    assert.deepEqual(request.body, { date: "2027-03-10", distanceMetres: 8047, durationSeconds: 2400, zone: 2, feeling: 7, comment: "Felt easy" });
  });

  it("sends only the fields an edit names, and null for the ones it clears", () => {
    const request = buildRequest(["edit-run", "2027-03-10", "abc", "--feeling", "6", "--clear", "comment"]);
    assert.equal(request.method, "PATCH");
    assert.equal(request.path, "/v1/me/logs/2027-03-10/abc");
    assert.deepEqual(request.body, { feeling: 6, comment: null });
  });

  it("refuses to clear a field the command does not have", () => {
    assert.throws(() => buildRequest(["edit-run", "2027-03-10", "abc", "--clear", "distanceMetres"]), UsageError);
  });

  it("requires --yes to delete a run or a session, and to clear a diary entry", () => {
    for (const argv of [["delete-run", "2027-03-10", "abc"], ["delete-strength", "2027-03-10", "abc"], ["clear-diary", "2027-03-10"]]) {
      assert.throws(() => buildRequest(argv), /--yes/, argv.join(" "));
      assert.doesNotThrow(() => buildRequest([...argv, "--yes"]), argv.join(" "));
    }
  });

  it("refuses a date that is not a date, before anything is sent", () => {
    assert.throws(() => buildRequest(["week", "March 8", "2027-03-14"]), UsageError);
    assert.throws(() => buildRequest(["log-run", "yesterday", "--km", "5", "--duration", "30:00"]), UsageError);
  });

  it("builds the diary read, and a diary save on the day's path that sends only the fields given", () => {
    const read = buildRequest(["diary", "2027-03-01", "2027-03-07"]);
    assert.equal(read.method, "GET");
    assert.equal(read.path, "/v1/me/diary");
    assert.deepEqual(read.query, { from: "2027-03-01", to: "2027-03-07" });
    const save = buildRequest(["set-diary", "2027-03-10", "--feeling", "6", "--comment", "Legs heavy."]);
    assert.equal(save.method, "PUT");
    assert.equal(save.path, "/v1/me/diary/2027-03-10");
    assert.deepEqual(save.body, { feeling: 6, comment: "Legs heavy." });
    assert.deepEqual(buildRequest(["set-diary", "2027-03-10", "--feeling", "6"]).body, { feeling: 6 });
    assert.deepEqual(buildRequest(["clear-diary", "2027-03-10", "--yes"]).body, {});
  });

  it("refuses set-diary with nothing to set, and points to clear-diary", () => {
    assert.throws(() => buildRequest(["set-diary", "2027-03-10"]), /clear-diary/);
  });

  it("saves the plan from a file as one PUT, and sends no end date unless the file has one", () => {
    const path = join(mkdtempSync(join(tmpdir(), "ms-plan-")), "plan.json");
    writeFileSync(path, JSON.stringify({ startDate: "2027-03-01", workouts: [{ date: "2027-03-02", title: "Easy 8", type: "easy" }] }));
    const request = buildRequest(["set-plan", "--file", path]);
    assert.equal(request.method, "PUT");
    assert.equal(request.path, "/v1/me/plan");
    assert.deepEqual(request.body, { startDate: "2027-03-01", workouts: [{ date: "2027-03-02", title: "Easy 8", type: "easy" }] });
    assert.equal("endDate" in request.body, false);
    assert.throws(() => buildRequest(["set-plan"]), UsageError);
    assert.throws(() => buildRequest(["set-plan", "--json", "{nope"]), /not valid JSON/);
  });

  it("saves the race as one PUT with its name and date, and sends only the fields given", () => {
    const request = buildRequest(["set-race", "--name", "City 10K", "--date", "2027-03-14", "--goal-km", "10", "--goal-pace", "5:00", "--units", "km", "--share-check-ins", "yes", "--comments", "on"]);
    assert.equal(request.method, "PUT");
    assert.equal(request.path, "/v1/me/race");
    assert.deepEqual(request.body, {
      name: "City 10K",
      date: "2027-03-14",
      goalDistanceMetres: 10000,
      goalPaceSecondsPerKm: 300,
      units: "km",
      shareFields: { checkIns: true },
      commentsEnabled: true,
    });
  });

  it("clears a goal or a unit only when asked, and refuses a race save with no name or date", () => {
    assert.deepEqual(buildRequest(["set-race", "--name", "City 10K", "--date", "2027-03-14", "--clear", "goal-pace,units"]).body, {
      name: "City 10K",
      date: "2027-03-14",
      goalPaceSecondsPerKm: null,
      units: null,
    });
    assert.throws(() => buildRequest(["set-race", "--date", "2027-03-14"]), /--name and --date/);
    assert.throws(() => buildRequest(["set-race", "--name", "X", "--date", "2027-03-14", "--clear", "notes"]), /cannot clear/);
    assert.throws(() => buildRequest(["set-race", "--name", "X", "--date", "2027-03-14", "--units", "km", "--clear", "units"]), /both name/);
    assert.throws(() => buildRequest(["set-race", "--name", "X", "--date", "2027-03-14", "--share-notes", "maybe"]), UsageError);
  });

  it("posts a race check-in with its note and place, and reads the race from its own path", () => {
    const request = buildRequest(["check-in", "--note", "Feeling good", "--place", "Mile 18"]);
    assert.equal(request.method, "POST");
    assert.equal(request.path, "/v1/me/race/check-ins");
    assert.deepEqual(request.body, { note: "Feeling good", place: "Mile 18" });
    assert.equal(buildRequest(["race"]).path, "/v1/me/race");
  });

  it("limits the generic request to the v1 API and to known methods", () => {
    assert.throws(() => buildRequest(["request", "GET", "/admin/users"]), UsageError);
    assert.throws(() => buildRequest(["request", "TRACE", "/v1/me/plan"]), UsageError);
    assert.equal(buildRequest(["request", "get", "/v1/me/plan"]).method, "GET");
  });

  it("names the commands when the command is unknown or missing", () => {
    assert.throws(() => buildRequest(["nope"]), /Unknown command/);
    assert.throws(() => buildRequest([]), /MILES_STILL_KEY/);
  });

  it("has no coach, roster, message, race-by-id or notes commands", () => {
    for (const name of ["roster", "athlete", "athlete-messages", "athlete-comments", "save-plan", "assign-plan", "remove-plan", "delete-draft", "races", "notes", "set-notes", "clear-notes", "send-message"]) {
      assert.equal(Object.hasOwn(COMMANDS, name), false, name);
    }
  });
});

describe("the commands and the API's routes", () => {
  const ROUTES_FILE = fileURLToPath(new URL("../../../../apps/functions/src/api/routes.ts", import.meta.url));
  const ROUTES = [...readFileSync(ROUTES_FILE, "utf-8").matchAll(/method: "(\w+)", pattern: "([^"]+)"/g)].map(([, method, pattern]) => ({ method, pattern }));
  const routeFor = (request) => ROUTES.find(({ method, pattern }) => method === request.method && new RegExp(`^${pattern.replace(/:\w+/g, "[^/]+")}$`).test(request.path));

  // One call of every command the skill has that reaches the API, with concrete values.
  const SAMPLES = [
    ["plan"],
    ["set-plan", "--json", '{"startDate":"2027-03-01","workouts":[]}'],
    ["week", "2027-03-01", "2027-03-07"],
    ["runs", "2027-03-01", "2027-03-07"],
    ["log-run", "2027-03-10", "--km", "8", "--duration", "44:00"],
    ["edit-run", "2027-03-10", "abc", "--feeling", "6"],
    ["delete-run", "2027-03-10", "abc", "--yes"],
    ["strength", "2027-03-01", "2027-03-07"],
    ["log-strength", "2027-03-10", "--duration", "45:00"],
    ["edit-strength", "2027-03-10", "abc", "--zone", "2"],
    ["delete-strength", "2027-03-10", "abc", "--yes"],
    ["diary", "2027-03-01", "2027-03-07"],
    ["set-diary", "2027-03-10", "--feeling", "6"],
    ["clear-diary", "2027-03-10", "--yes"],
    ["injuries"],
    ["report-injury", "--title", "Calf", "--severity", "noticed", "--started-on", "2027-03-08"],
    ["injury-update", "inj1", "--note", "Better"],
    ["heal-injury", "inj1"],
    ["race"],
    ["set-race", "--name", "City 10K", "--date", "2027-03-14"],
    ["check-in", "--note", "Good"],
  ];

  it("sends every command to a route the API has, with the same method", () => {
    for (const argv of SAMPLES) {
      const request = buildRequest(argv);
      assert.ok(routeFor(request), `${argv[0]} sends ${request.method} ${request.path}, which routes.ts does not have`);
    }
  });

  it("has a command for every route the API has", () => {
    const reached = new Set(SAMPLES.map((argv) => routeFor(buildRequest(argv))).map((route) => `${route.method} ${route.pattern}`));
    for (const route of ROUTES) assert.ok(reached.has(`${route.method} ${route.pattern}`), `no command reaches ${route.method} ${route.pattern}`);
  });
});

describe("the key and the address", () => {
  it("accepts an agent key and refuses anything else, without echoing it", () => {
    assert.equal(keyFrom(ENV), KEY);
    assert.throws(() => keyFrom({}), UsageError);
    assert.throws(() => keyFrom({ MILES_STILL_KEY: "sk-not-ours" }), (error) => error instanceof UsageError && !error.message.includes("sk-not-ours"));
  });

  it("sends a key only over https, or to this machine", () => {
    assert.equal(baseUrlFrom({}), "https://miles-still.web.app/api");
    assert.equal(baseUrlFrom({ MILES_STILL_URL: "http://localhost:5001/api/" }), "http://localhost:5001/api");
    assert.throws(() => baseUrlFrom({ MILES_STILL_URL: "http://example.com/api" }), /https/);
    assert.throws(() => baseUrlFrom({ MILES_STILL_URL: "not a url" }), UsageError);
  });
});

describe("sending", () => {
  it("sends the key as a bearer token, and no idempotency key on a read", async () => {
    const { impl, calls } = fakeFetch(200, [{ id: "w1" }]);
    const result = await run(["week", "2027-03-08", "2027-03-14"], ENV, impl);
    assert.equal(result.status, 200);
    assert.equal(calls[0].url, "https://miles-still.web.app/api/v1/me/week?from=2027-03-08&to=2027-03-14");
    assert.equal(calls[0].headers.Authorization, `Bearer ${KEY}`);
    assert.equal(calls[0].headers["Idempotency-Key"], undefined);
    assert.equal(calls[0].body, undefined);
  });

  it("adds an idempotency key to a write, and uses the one it is given so a retry writes once", async () => {
    const first = fakeFetch(201, { id: "r1" });
    await run(["log-run", "2027-03-10", "--km", "8", "--duration", "44:00"], ENV, first.impl);
    assert.match(first.calls[0].headers["Idempotency-Key"], /^[0-9a-f-]{36}$/);
    assert.equal(first.calls[0].headers["Content-Type"], "application/json");

    const retry = fakeFetch(201, { id: "r1" });
    await run(["log-run", "2027-03-10", "--km", "8", "--duration", "44:00", "--idempotency-key", "run-2027-03-10"], ENV, retry.impl);
    assert.equal(retry.calls[0].headers["Idempotency-Key"], "run-2027-03-10");
  });

  it("returns a failure as a result with the error, and the wait on a 429", async () => {
    const refused = await run(["plan"], ENV, fakeFetch(403, { error: { code: "permission-denied", message: "This key lacks plan:read." } }).impl);
    assert.equal(refused.status, 403);
    assert.equal(refused.body.error.code, "permission-denied");
    const limited = await run(["plan"], ENV, fakeFetch(429, { error: { code: "resource-exhausted", message: "Slow down." } }, { "retry-after": "30" }).impl);
    assert.equal(limited.retryAfter, "30");
  });

  it("adds a hint to a missing-scope refusal that says where to add the scope", async () => {
    const result = await run(["plan"], ENV, fakeFetch(403, { error: { code: "missing-scope", message: 'This key does not have the "plan:read" scope.' } }).impl);
    assert.equal(result.status, 403);
    assert.match(result.body.error.hint, /Agent access/);
    assert.equal(result.body.error.code, "missing-scope");
  });

  it("reports a reply that is not JSON without throwing", async () => {
    const result = await run(["plan"], ENV, fakeFetch(502, "<html>bad gateway</html>").impl);
    assert.equal(result.body.error.code, "bad-response");
  });

  it("sends nothing when the call is wrong", async () => {
    const { impl, calls } = fakeFetch();
    await assert.rejects(run(["delete-run", "2027-03-10", "abc"], ENV, impl), UsageError);
    await assert.rejects(run(["plan"], {}, impl), UsageError);
    assert.equal(calls.length, 0);
  });
});

describe("the .env file", () => {
  const write = (text) => {
    const path = join(mkdtempSync(join(tmpdir(), "ms-env-")), ".env");
    writeFileSync(path, text);
    return path;
  };

  it("reads the key and the address, with quotes, export and comments", () => {
    const path = write(`# a comment\nexport MILES_STILL_KEY="${KEY}"\nMILES_STILL_URL='http://localhost:5001/api'\n`);
    assert.deepEqual(readEnvFile(path), { MILES_STILL_KEY: KEY, MILES_STILL_URL: "http://localhost:5001/api" });
  });

  it("reads only the two names, so the file cannot set PATH or anything else", () => {
    const path = write(`PATH=/tmp/evil\nNODE_OPTIONS=--require x\nMILES_STILL_KEY=${KEY}\n`);
    assert.deepEqual(readEnvFile(path), { MILES_STILL_KEY: KEY });
  });

  it("is empty when the file is missing", () => {
    assert.deepEqual(readEnvFile(join(tmpdir(), "does-not-exist", ".env")), {});
  });
});
