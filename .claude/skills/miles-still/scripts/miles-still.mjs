#!/usr/bin/env node
// A small command line client for the Miles Still API (D-124). No dependencies and no build: it needs Node 20 or later.
// It reads the key from MILES_STILL_KEY, calls /api/v1, and prints the answer as JSON. It never prints the key.
//
//   node miles-still.mjs week 2027-03-08 2027-03-14
//   node miles-still.mjs log-run 2027-03-10 --km 8 --duration 44:00 --zone 2 --feeling 7
//
// Run it with no arguments to see every command.
import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import { fileURLToPath, pathToFileURL } from "node:url";

export const DEFAULT_BASE = "https://miles-still.web.app/api";
const METRES_PER_MILE = 1609.344;
const DATE = /^\d{4}-\d{2}-\d{2}$/;

/** A mistake in how the script was called. Exit code 2, and nothing is sent. */
export class UsageError extends Error {}

const need = (condition, message) => {
  if (!condition) throw new UsageError(message);
};

// ---- Parsing --------------------------------------------------------------------------------------------------------------

const BOOLEAN_FLAGS = new Set(["yes"]);

/** `--flag value`, `--flag=value` and `--yes`. Everything else is positional. */
export function parseArgs(argv) {
  const positional = [];
  const flags = {};
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (!arg.startsWith("--")) {
      positional.push(arg);
      continue;
    }
    const [name, inline] = arg.slice(2).split(/=(.*)/s, 2);
    if (inline !== undefined) flags[name] = inline;
    else if (BOOLEAN_FLAGS.has(name)) flags[name] = true;
    else {
      need(i + 1 < argv.length, `--${name} needs a value.`);
      flags[name] = argv[(i += 1)];
    }
  }
  return { positional, flags };
}

/** "44:00" is 44 minutes, "1:05:00" is an hour and 5 minutes, and "2700" is 2,700 seconds. */
export function parseDuration(text) {
  need(typeof text === "string" && /^\d+(:\d{1,2}){0,2}$/.test(text), `"${text}" is not a duration. Use 44:00, 1:05:00, or seconds.`);
  const parts = text.split(":").map(Number);
  need(parts.slice(1).every((part) => part < 60), `"${text}" is not a duration. Minutes and seconds are under 60.`);
  return parts.reduce((total, part) => total * 60 + part, 0);
}

/** Exactly one of --km, --mi and --meters, as meters. The API stores meters. */
export function distanceMetres(flags) {
  const given = ["km", "mi", "meters"].filter((name) => flags[name] !== undefined);
  need(given.length === 1, "Give the distance with exactly one of --km, --mi or --meters.");
  const value = Number(flags[given[0]]);
  need(Number.isFinite(value) && value > 0, `--${given[0]} must be a number above zero.`);
  const meters = given[0] === "km" ? value * 1000 : given[0] === "mi" ? value * METRES_PER_MILE : value;
  return Math.round(meters);
}

function date(value, name) {
  need(DATE.test(value ?? ""), `${name} must be a date such as 2027-03-14.`);
  return value;
}

const range = (positional) => ({ from: date(positional[0], "from"), to: date(positional[1], "to") });

function number(value, name) {
  const n = Number(value);
  need(value !== undefined && Number.isFinite(n), `--${name} must be a number.`);
  return n;
}

/** The body fields a flag set names. `--clear zone,comment` sends null for those, which removes them on an edit. */
function fields(flags, spec) {
  const body = {};
  for (const [flag, field, kind] of spec) {
    if (flags[flag] === undefined) continue;
    body[field] = kind === "number" ? number(flags[flag], flag) : kind === "duration" ? parseDuration(flags[flag]) : String(flags[flag]);
  }
  for (const name of String(flags.clear ?? "").split(",").filter(Boolean)) {
    need(spec.some(([, field]) => field === name), `--clear cannot clear "${name}".`);
    body[name] = null;
  }
  return body;
}

function confirmed(flags, what) {
  need(flags.yes === true, `${what} Ask the person first, then run it again with --yes.`);
}

function bodyFrom(flags) {
  need(flags.json !== undefined || flags.file !== undefined, "Give the body with --json '{...}' or --file path.");
  try {
    return JSON.parse(flags.json ?? readFileSync(flags.file, "utf-8"));
  } catch {
    throw new UsageError("The body is not valid JSON.");
  }
}

// ---- Commands -------------------------------------------------------------------------------------------------------------

const RUN_FIELDS = [["zone", "zone", "number"], ["feeling", "feeling", "number"], ["comment", "comment", "text"]];
const STRENGTH_FIELDS = [["name", "name", "text"], ["zone", "zone", "number"], ["sets", "totalSets", "number"], ["reps", "totalReps", "number"]];
const COACH_READS = ["plan", "week", "logs", "strength", "notes", "injuries"];

/** command name to a function from { positional, flags } to { method, path, query?, body? }, and a one-line help. */
export const COMMANDS = {
  plan: ["plan", ({}) => ({ method: "GET", path: "/v1/me/plan" })],
  week: ["week FROM TO", ({ positional }) => ({ method: "GET", path: "/v1/me/week", query: range(positional) })],
  runs: ["runs FROM TO", ({ positional }) => ({ method: "GET", path: "/v1/me/logs", query: range(positional) })],
  "log-run": [
    "log-run DATE (--km N | --mi N | --meters N) --duration 44:00 [--zone 1-5] [--feeling 1-10] [--comment TEXT]",
    ({ positional, flags }) => ({
      method: "POST",
      path: "/v1/me/logs",
      body: { date: date(positional[0], "date"), distanceMetres: distanceMetres(flags), durationSeconds: parseDuration(flags.duration), ...fields(flags, RUN_FIELDS) },
    }),
  ],
  "edit-run": [
    "edit-run DATE ID [--km N | --mi N | --meters N] [--duration 44:00] [--zone N] [--feeling N] [--comment TEXT] [--clear zone,feeling,comment]",
    ({ positional, flags }) => ({
      method: "PATCH",
      path: `/v1/me/logs/${date(positional[0], "date")}/${positional[1]}`,
      body: {
        ...(["km", "mi", "meters"].some((name) => flags[name] !== undefined) ? { distanceMetres: distanceMetres(flags) } : {}),
        ...(flags.duration !== undefined ? { durationSeconds: parseDuration(flags.duration) } : {}),
        ...fields(flags, RUN_FIELDS),
      },
    }),
  ],
  "delete-run": [
    "delete-run DATE ID --yes",
    ({ positional, flags }) => (confirmed(flags, "Deleting a run cannot be undone."), { method: "DELETE", path: `/v1/me/logs/${date(positional[0], "date")}/${positional[1]}` }),
  ],
  strength: ["strength FROM TO", ({ positional }) => ({ method: "GET", path: "/v1/me/strength", query: range(positional) })],
  "log-strength": [
    "log-strength DATE --duration 45:00 [--name TEXT] [--zone N] [--sets N] [--reps N]",
    ({ positional, flags }) => ({
      method: "POST",
      path: "/v1/me/strength",
      body: { date: date(positional[0], "date"), durationSeconds: parseDuration(flags.duration), ...fields(flags, STRENGTH_FIELDS) },
    }),
  ],
  "edit-strength": [
    "edit-strength DATE ID [--duration 45:00] [--name TEXT] [--zone N] [--sets N] [--reps N] [--new-date DATE] [--clear name,zone,totalSets,totalReps]",
    ({ positional, flags }) => ({
      method: "PATCH",
      path: `/v1/me/strength/${date(positional[0], "date")}/${positional[1]}`,
      body: {
        ...(flags.duration !== undefined ? { durationSeconds: parseDuration(flags.duration) } : {}),
        ...(flags["new-date"] !== undefined ? { date: date(flags["new-date"], "--new-date") } : {}),
        ...fields(flags, STRENGTH_FIELDS),
      },
    }),
  ],
  "delete-strength": [
    "delete-strength DATE ID --yes",
    ({ positional, flags }) => (confirmed(flags, "Deleting a session cannot be undone."), { method: "DELETE", path: `/v1/me/strength/${date(positional[0], "date")}/${positional[1]}` }),
  ],
  notes: ["notes FROM TO", ({ positional }) => ({ method: "GET", path: "/v1/me/notes", query: range(positional) })],
  "set-notes": [
    "set-notes DATE [--feeling 1-10] [--comment TEXT]",
    ({ positional, flags }) => {
      const body = fields(flags, [["feeling", "feeling", "number"], ["comment", "comment", "text"]]);
      need(Object.keys(body).length > 0, "Give --feeling, --comment, or both. To remove a day's notes use clear-notes.");
      return { method: "PUT", path: `/v1/me/notes/${date(positional[0], "date")}`, body };
    },
  ],
  "clear-notes": [
    "clear-notes DATE --yes",
    ({ positional, flags }) => (confirmed(flags, "This removes the day's notes."), { method: "PUT", path: `/v1/me/notes/${date(positional[0], "date")}`, body: {} }),
  ],
  injuries: ["injuries", () => ({ method: "GET", path: "/v1/me/injuries" })],
  "report-injury": [
    "report-injury --title TEXT --severity SEVERITY --started-on DATE [--note TEXT]",
    ({ flags }) => ({
      method: "POST",
      path: "/v1/me/injuries",
      body: { title: String(flags.title ?? ""), severity: flags.severity, startedOn: date(flags["started-on"], "--started-on"), ...(flags.note !== undefined ? { note: String(flags.note) } : {}) },
    }),
  ],
  "injury-update": [
    "injury-update ID [--severity SEVERITY] [--note TEXT]",
    ({ positional, flags }) => ({ method: "POST", path: `/v1/me/injuries/${positional[0]}/updates`, body: fields(flags, [["severity", "severity", "text"], ["note", "note", "text"]]) }),
  ],
  "heal-injury": [
    "heal-injury ID [--note TEXT]",
    ({ positional, flags }) => ({ method: "POST", path: `/v1/me/injuries/${positional[0]}/heal`, body: fields(flags, [["note", "note", "text"]]) }),
  ],
  messages: ["messages [--limit N]", ({ flags }) => ({ method: "GET", path: "/v1/me/messages", query: flags.limit !== undefined ? { limit: flags.limit } : {} })],
  "send-message": ["send-message --text TEXT", ({ flags }) => ({ method: "POST", path: "/v1/me/messages", body: { text: String(flags.text ?? "") } })],
  comments: ["comments LOG_ID", ({ positional }) => ({ method: "GET", path: `/v1/me/logs/${positional[0]}/comments` })],
  comment: ["comment LOG_ID --text TEXT", ({ positional, flags }) => ({ method: "POST", path: `/v1/me/logs/${positional[0]}/comments`, body: { text: String(flags.text ?? "") } })],
  races: ["races", () => ({ method: "GET", path: "/v1/me/races" })],
  "check-in": [
    "check-in EVENT_ID --note TEXT [--place TEXT]",
    ({ positional, flags }) => ({ method: "POST", path: `/v1/me/races/${positional[0]}/check-ins`, body: fields(flags, [["note", "note", "text"], ["place", "place", "text"]]) }),
  ],

  // Coach
  roster: ["roster", () => ({ method: "GET", path: "/v1/coach/roster" })],
  athlete: [
    `athlete ATHLETE_ID ${COACH_READS.join("|")} [FROM TO]  (plan and injuries take no dates)`,
    ({ positional }) => {
      const [athleteId, resource] = positional;
      need(COACH_READS.includes(resource), `Choose one of: ${COACH_READS.join(", ")}.`);
      const dated = resource !== "plan" && resource !== "injuries";
      return { method: "GET", path: `/v1/coach/athletes/${athleteId}/${resource}`, query: dated ? range(positional.slice(2)) : {} };
    },
  ],
  "athlete-messages": ["athlete-messages ATHLETE_ID [--limit N]", ({ positional, flags }) => ({ method: "GET", path: `/v1/coach/athletes/${positional[0]}/messages`, query: flags.limit !== undefined ? { limit: flags.limit } : {} })],
  "athlete-send-message": ["athlete-send-message ATHLETE_ID --text TEXT", ({ positional, flags }) => ({ method: "POST", path: `/v1/coach/athletes/${positional[0]}/messages`, body: { text: String(flags.text ?? "") } })],
  "athlete-comments": ["athlete-comments ATHLETE_ID LOG_ID", ({ positional }) => ({ method: "GET", path: `/v1/coach/athletes/${positional[0]}/logs/${positional[1]}/comments` })],
  "athlete-comment": ["athlete-comment ATHLETE_ID LOG_ID --text TEXT", ({ positional, flags }) => ({ method: "POST", path: `/v1/coach/athletes/${positional[0]}/logs/${positional[1]}/comments`, body: { text: String(flags.text ?? "") } })],
  "save-plan": ["save-plan ATHLETE_ID (--file plan.json | --json '{...}')", ({ positional, flags }) => ({ method: "POST", path: `/v1/coach/athletes/${positional[0]}/plans`, body: bodyFrom(flags) })],
  "remove-plan": [
    "remove-plan ATHLETE_ID PLAN_ID --yes",
    ({ positional, flags }) => (confirmed(flags, "Removing a plan deletes its workouts from the athlete's week."), { method: "DELETE", path: `/v1/coach/athletes/${positional[0]}/plans/${positional[1]}` }),
  ],
  "delete-draft": [
    "delete-draft PLAN_ID --yes",
    ({ positional, flags }) => (confirmed(flags, "Deleting a draft cannot be undone."), { method: "DELETE", path: `/v1/coach/plans/${positional[0]}` }),
  ],
  "assign-plan": [
    "assign-plan ATHLETE_ID PLAN_ID --yes",
    ({ positional, flags }) => (confirmed(flags, "Assigning a plan puts it in front of the athlete."), { method: "POST", path: `/v1/coach/athletes/${positional[0]}/plans/${positional[1]}/assign` }),
  ],

  // Any route, for what the commands above do not cover.
  request: [
    "request METHOD PATH [--query a=1&b=2] [--file body.json | --json '{...}']",
    ({ positional, flags }) => {
      const method = String(positional[0] ?? "").toUpperCase();
      need(["GET", "POST", "PUT", "PATCH", "DELETE"].includes(method), "METHOD must be GET, POST, PUT, PATCH or DELETE.");
      need(/^\/v1\//.test(positional[1] ?? ""), "PATH must start with /v1/.");
      if (method === "DELETE") confirmed(flags, "This deletes.");
      return {
        method,
        path: positional[1],
        query: Object.fromEntries(new URLSearchParams(flags.query ?? "")),
        ...(method === "GET" || method === "DELETE" ? {} : { body: bodyFrom(flags) }),
      };
    },
  ],
};

export function helpText() {
  return ["Miles Still. Needs MILES_STILL_KEY in the environment.", "", ...Object.values(COMMANDS).map(([usage]) => `  ${usage}`)].join("\n");
}

/** Turns the arguments into the request to send. Throws UsageError for a mistake, before anything is sent. */
export function buildRequest(argv) {
  const { positional, flags } = parseArgs(argv);
  const [name, ...rest] = positional;
  need(name !== undefined && Object.hasOwn(COMMANDS, name), name ? `Unknown command "${name}". Run with no arguments to see the commands.` : helpText());
  const request = COMMANDS[name][1]({ positional: rest, flags });
  return { query: {}, ...request, idempotencyKey: flags["idempotency-key"] };
}

// ---- Sending --------------------------------------------------------------------------------------------------------------

/** A key only goes over https, or to this machine while developing. */
export function baseUrlFrom(env) {
  const base = (env.MILES_STILL_URL ?? DEFAULT_BASE).replace(/\/+$/, "");
  let url;
  try {
    url = new URL(base);
  } catch {
    throw new UsageError("MILES_STILL_URL is not a URL.");
  }
  need(url.protocol === "https:" || ["localhost", "127.0.0.1"].includes(url.hostname), "MILES_STILL_URL must use https.");
  return base;
}

export function keyFrom(env) {
  const key = env.MILES_STILL_KEY;
  need(
    typeof key === "string" && /^msk_[A-Za-z0-9_-]+$/.test(key),
    "Set MILES_STILL_KEY to an agent key. Make one in Miles Still under Account, then Agent access. Never paste it into a file.",
  );
  return key;
}

/**
 * Runs one command. Resolves with { status, body }; a failed call is a result, not an exception, so the caller decides the exit
 * code. `fetchImpl` is injected for tests.
 */
export async function run(argv, env = process.env, fetchImpl = fetch) {
  const request = buildRequest(argv);
  const key = keyFrom(env);
  const url = new URL(`${baseUrlFrom(env)}${request.path}`);
  for (const [name, value] of Object.entries(request.query)) url.searchParams.set(name, String(value));
  const write = request.method !== "GET";
  const headers = { Authorization: `Bearer ${key}`, Accept: "application/json" };
  if (request.body !== undefined) headers["Content-Type"] = "application/json";
  // A retry of the same write must send the same key, or the write is made twice. Pass --idempotency-key when retrying.
  if (write) headers["Idempotency-Key"] = request.idempotencyKey ?? randomUUID();
  const response = await fetchImpl(url, { method: request.method, headers, body: request.body !== undefined ? JSON.stringify(request.body) : undefined });
  const text = await response.text();
  let body;
  try {
    body = text ? JSON.parse(text) : null;
  } catch {
    body = { error: { code: "bad-response", message: text.slice(0, 200) } };
  }
  const retryAfter = response.headers?.get?.("retry-after");
  if (body?.error?.code === "missing-scope") {
    body.error.hint = "An athlete's key runs plan, week, runs and the other athlete commands. A coach's key runs roster, athlete, save-plan and assign-plan, and never holds athlete scopes. Choose a command your key's scopes allow, or make a key with the scope in Account, Agent access.";
  }
  return { status: response.status, body, ...(retryAfter ? { retryAfter } : {}) };
}

const ENV_FILE = fileURLToPath(new URL("../.env", import.meta.url));
const ENV_NAMES = new Set(["MILES_STILL_KEY", "MILES_STILL_URL"]);

/**
 * The two settings this client uses, from a `.env` file beside the skill (git-ignored). Only those two names are read, so the file
 * cannot change anything else. A missing or unreadable file is no error: the key may come from the environment instead.
 */
export function readEnvFile(path = ENV_FILE) {
  let text;
  try {
    text = readFileSync(path, "utf-8");
  } catch {
    return {};
  }
  const found = {};
  for (const line of text.split(/\r?\n/)) {
    const match = /^\s*(?:export\s+)?([A-Z_]+)\s*=\s*(.*?)\s*$/.exec(line);
    if (!match || !ENV_NAMES.has(match[1])) continue;
    found[match[1]] = match[2].replace(/^(["'])(.*)\1$/, "$2");
  }
  return found;
}

async function main() {
  try {
    // A variable set in the environment wins over the file.
    const result = await run(process.argv.slice(2), { ...readEnvFile(), ...process.env });
    const ok = result.status >= 200 && result.status < 300;
    (ok ? process.stdout : process.stderr).write(`${JSON.stringify(ok ? result.body : { status: result.status, ...(result.retryAfter ? { retryAfterSeconds: Number(result.retryAfter) } : {}), ...result.body }, null, 2)}\n`);
    process.exitCode = ok ? 0 : 1;
  } catch (error) {
    if (error instanceof UsageError) {
      process.stderr.write(`${error.message}\n`);
      process.exitCode = 2;
    } else {
      process.stderr.write(`Could not reach Miles Still: ${error instanceof Error ? error.message : "unknown error"}\n`);
      process.exitCode = 1;
    }
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) await main();
