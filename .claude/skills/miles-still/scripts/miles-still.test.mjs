// Run with: node --test .claude/skills/miles-still/scripts
import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { UsageError, baseUrlFrom, buildRequest, distanceMetres, keyFrom, parseArgs, parseDuration, readEnvFile, run } from "./miles-still.mjs";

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

  it("requires --yes to delete a run or a session, to clear notes, and to assign a plan", () => {
    for (const argv of [["delete-run", "2027-03-10", "abc"], ["delete-strength", "2027-03-10", "abc"], ["clear-notes", "2027-03-10"], ["assign-plan", "ath", "plan"]]) {
      assert.throws(() => buildRequest(argv), /--yes/, argv.join(" "));
      assert.doesNotThrow(() => buildRequest([...argv, "--yes"]), argv.join(" "));
    }
  });

  it("refuses a date that is not a date, before anything is sent", () => {
    assert.throws(() => buildRequest(["week", "March 8", "2027-03-14"]), UsageError);
    assert.throws(() => buildRequest(["log-run", "yesterday", "--km", "5", "--duration", "30:00"]), UsageError);
  });

  it("refuses set-notes with nothing to set", () => {
    assert.throws(() => buildRequest(["set-notes", "2027-03-10"]), /clear-notes/);
  });

  it("builds a coach read of one athlete, with dates only where the resource has them", () => {
    assert.equal(buildRequest(["athlete", "ath-1", "logs", "2027-03-01", "2027-03-07"]).path, "/v1/coach/athletes/ath-1/logs");
    assert.deepEqual(buildRequest(["athlete", "ath-1", "injuries"]).query, {});
    assert.throws(() => buildRequest(["athlete", "ath-1", "logs"]), UsageError);
    assert.throws(() => buildRequest(["athlete", "ath-1", "everything"]), UsageError);
  });

  it("builds a plan removal and a draft delete, and needs --yes for both", () => {
    assert.throws(() => buildRequest(["remove-plan", "ath", "plan"]), /--yes/);
    assert.throws(() => buildRequest(["delete-draft", "plan"]), /--yes/);
    assert.deepEqual(
      { method: buildRequest(["remove-plan", "ath", "plan", "--yes"]).method, path: buildRequest(["remove-plan", "ath", "plan", "--yes"]).path },
      { method: "DELETE", path: "/v1/coach/athletes/ath/plans/plan" },
    );
    assert.equal(buildRequest(["delete-draft", "plan", "--yes"]).path, "/v1/coach/plans/plan");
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

  it("adds a hint to a missing-scope refusal, so a coach key is steered to roster", async () => {
    const result = await run(["plan"], ENV, fakeFetch(403, { error: { code: "missing-scope", message: 'This key does not have the "plan:read" scope.' } }).impl);
    assert.equal(result.status, 403);
    assert.match(result.body.error.hint, /roster/);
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
