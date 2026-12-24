// The API's routes and the one path every request takes (D-124): authenticate the key, check its scope, count the request
// against the limits, check the idempotency key on writes, run the handler, and record the outcome in the audit log.
import type { AgentScope } from "@milesstill/identity/model/agentKeys";
import type { Deps } from "../lib/deps";
import { authenticate, requireScope, type Principal } from "./auth";
import { recordAudit } from "./audit";
import { ApiError, toFailure } from "./errors";
import { claim, finish, idempotencyId, release } from "./idempotency";
import { checkRateLimit } from "./ratelimit";

export type Method = "GET" | "POST" | "PUT" | "PATCH" | "DELETE";

export type Request = {
  method: string;
  path: string;
  query: Record<string, string | undefined>;
  body: unknown;
  headers: Record<string, string | undefined>;
};

export type Params = Record<string, string>;

export type Ctx = { principal: Principal; deps: Deps; query: Record<string, string | undefined>; body: unknown };

export type Reply = { status?: number; body: unknown };

export type Route = {
  method: Method;
  pattern: string;
  scope: AgentScope;
  /** A write changes data. Writes may carry an Idempotency-Key. */
  write?: boolean;
  run: (ctx: Ctx, params: Params) => Promise<Reply | unknown>;
};

export type Response = { status: number; body: unknown; headers: Record<string, string> };

/** Matches `/v1/me/logs/:date/:id` against `/v1/me/logs/2027-01-05/abc`. Returns null when the path does not match. */
export function matchRoute(method: string, path: string, routes: readonly Route[]): { route: Route; params: Params } | null {
  const parts = path.split("/").filter((part) => part.length > 0);
  for (const route of routes) {
    if (route.method !== method) continue;
    const pattern = route.pattern.split("/").filter((part) => part.length > 0);
    if (pattern.length !== parts.length) continue;
    const params: Params = {};
    let ok = true;
    for (let i = 0; i < pattern.length && ok; i += 1) {
      if (pattern[i].startsWith(":")) {
        try {
          params[pattern[i].slice(1)] = decodeURIComponent(parts[i]);
        } catch {
          ok = false;
        }
      } else {
        ok = pattern[i] === parts[i];
      }
    }
    if (ok) return { route, params };
  }
  return null;
}

/** Runs one request end to end. Never throws: every outcome is a response. */
export async function dispatch(request: Request, routes: readonly Route[], deps: Deps): Promise<Response> {
  const matched = matchRoute(request.method, request.path, routes);
  if (!matched) return fail(new ApiError(404, "not-found", "There is no such route."), {});

  let principal: Principal | null = null;
  const routeName = `${request.method} ${matched.route.pattern}`;
  try {
    principal = await authenticate(request.headers.authorization, deps);
    requireScope(principal, matched.route.scope);
    await checkRateLimit(deps, principal.keyId);

    const key = matched.route.write && request.headers["idempotency-key"] !== undefined ? idempotencyId(request.headers["idempotency-key"]) : null;
    if (key) {
      const earlier = await claim(deps, principal.uid, key);
      if ("replay" in earlier) return { status: earlier.replay.status, body: earlier.replay.body, headers: {} };
    }

    try {
      const result = (await matched.route.run({ principal, deps, query: request.query, body: request.body }, matched.params)) as Reply;
      const reply = isReply(result) ? result : { body: result };
      const status = reply.status ?? 200;
      if (key) await finish(deps, principal.uid, key, status, reply.body);
      await recordAudit(deps, principal.uid, { keyId: principal.keyId, method: request.method, route: routeName, status });
      return { status, body: reply.body, headers: {} };
    } catch (error) {
      if (key) await release(deps, principal.uid, key);
      throw error;
    }
  } catch (error) {
    const failure = toFailure(error);
    if (principal) await recordAudit(deps, principal.uid, { keyId: principal.keyId, method: request.method, route: routeName, status: failure.status });
    return fail(error, failure.headers);
  }
}

function fail(error: unknown, headers: Record<string, string>): Response {
  const failure = toFailure(error);
  if (failure.status === 500) console.error(JSON.stringify({ api: "internal", error: error instanceof Error ? error.name : "unknown" }));
  return { status: failure.status, body: failure.body, headers: { ...headers, ...(error instanceof ApiError ? error.headers : {}) } };
}

function isReply(value: unknown): value is Reply {
  return typeof value === "object" && value !== null && "body" in value && Object.keys(value).every((key) => key === "body" || key === "status");
}
