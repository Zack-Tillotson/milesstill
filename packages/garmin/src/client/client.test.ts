import { describe, expect, it } from "vitest";
import { createGarminClient, parseRetryAfter, type FetchLike } from "./client";
import { GarminAuthError, GarminError, GarminHttpError, GarminNetworkError, GarminRateLimitError } from "./errors";
import { jwtExpiryMs } from "./jwt";
import activitySearch from "../../fixtures/activity-search.json";
import activitySummary from "../../fixtures/activity-summary.json";
import activityTypes from "../../fixtures/activity-types.json";

// A JWT with an `exp` claim. The signature is not checked by the client, so a placeholder is enough.
function jwt(exp: number): string {
  const encode = (value: object) => Buffer.from(JSON.stringify(value)).toString("base64url");
  return `${encode({ alg: "HS256", typ: "JWT" })}.${encode({ sub: "alex", exp })}.signature`;
}

type Call = { url: string; init?: RequestInit };

/** A fake fetch that answers each call with the next response, and records the calls. */
function fakeFetch(...responses: Array<Response | Error>) {
  const calls: Call[] = [];
  const fetch: FetchLike = async (url, init) => {
    calls.push({ url, init });
    const next = responses.shift();
    if (next === undefined) throw new Error("No response queued");
    if (next instanceof Error) throw next;
    return next;
  };
  return { fetch, calls };
}

const json = (body: unknown, status = 200, headers: Record<string, string> = {}) =>
  new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json", ...headers } });

const BASE = "https://personal.connectapi.garmin.com";

describe("getToken", () => {
  it("exchanges the key for a token, sends the key as an ApiKey header, and reads the expiry", async () => {
    const exp = 1_800_000_000;
    const { fetch, calls } = fakeFetch(new Response(jwt(exp), { status: 200 }));
    const client = createGarminClient({ fetch });
    const token = await client.getToken("secret-key");

    expect(calls[0].url).toBe(`${BASE}/personalapitoken-service/personal-api/personal-api-key/token`);
    expect(calls[0].init?.method).toBe("POST");
    expect(calls[0].init?.headers).toMatchObject({ Authorization: "ApiKey secret-key" });
    expect(token).toEqual({ accessToken: jwt(exp), expiresAt: exp * 1000 });
  });

  it("returns the token without an expiry when it is not a readable JWT", async () => {
    const { fetch } = fakeFetch(new Response("opaque-token", { status: 200 }));
    expect(await createGarminClient({ fetch }).getToken("k")).toEqual({ accessToken: "opaque-token" });
  });

  it("maps 401 and 403 to GarminAuthError, and never puts the key in the message", async () => {
    for (const status of [401, 403]) {
      const { fetch } = fakeFetch(new Response("nope", { status }));
      const error = await createGarminClient({ fetch }).getToken("very-secret").catch((e: unknown) => e);
      expect(error).toBeInstanceOf(GarminAuthError);
      expect((error as GarminAuthError).status).toBe(status);
      expect(String(error)).not.toContain("very-secret");
    }
  });

  it("rejects an empty token", async () => {
    const { fetch } = fakeFetch(new Response("   ", { status: 200 }));
    await expect(createGarminClient({ fetch }).getToken("k")).rejects.toBeInstanceOf(GarminError);
  });
});

describe("listActivities", () => {
  it("sends the range, paging and filters as query parameters with the bearer token", async () => {
    const { fetch, calls } = fakeFetch(json([]));
    await createGarminClient({ fetch }).listActivities("tok", {
      activityType: "running",
      startDate: "2026-12-01",
      endDate: "2026-12-20",
      start: 99,
      limit: 99,
      sortOrder: "asc",
      excludeChildren: true,
    });
    const url = new URL(calls[0].url);
    expect(url.pathname).toBe("/activitylist-service/activities/search/activities");
    expect(Object.fromEntries(url.searchParams)).toEqual({
      activityType: "running",
      startDate: "2026-12-01",
      endDate: "2026-12-20",
      start: "99",
      limit: "99",
      sortOrder: "asc",
      excludeChildren: "true",
    });
    expect(calls[0].init?.headers).toMatchObject({ Authorization: "Bearer tok" });
  });

  it("returns the summaries from the fixture", async () => {
    const { fetch } = fakeFetch(json(activitySearch));
    const activities = await createGarminClient({ fetch }).listActivities("tok", {});
    expect(activities).toHaveLength(activitySearch.length);
    expect(activities[0].activityId).toBe(21000000001);
  });

  it("rejects a body that is not an array", async () => {
    const { fetch } = fakeFetch(json({ error: "unexpected" }));
    await expect(createGarminClient({ fetch }).listActivities("tok", {})).rejects.toBeInstanceOf(GarminError);
  });
});

describe("getActivity, getActivityTypes, downloadActivityFile", () => {
  it("gets one activity by id", async () => {
    const { fetch, calls } = fakeFetch(json(activitySummary));
    const detail = await createGarminClient({ fetch }).getActivity("tok", 21000000001);
    expect(calls[0].url).toBe(`${BASE}/activity-service/activity/21000000001`);
    expect(detail.activityName).toBe("Morning run");
  });

  it("refuses an id that is not a positive integer, without calling Garmin", async () => {
    const { fetch, calls } = fakeFetch();
    await expect(createGarminClient({ fetch }).getActivity("tok", -1)).rejects.toBeInstanceOf(GarminError);
    await expect(createGarminClient({ fetch }).downloadActivityFile("tok", 1.5)).rejects.toBeInstanceOf(GarminError);
    expect(calls).toHaveLength(0);
  });

  it("gets the simple activity types", async () => {
    const { fetch, calls } = fakeFetch(json(activityTypes));
    const types = await createGarminClient({ fetch }).getActivityTypes("tok");
    expect(calls[0].url).toBe(`${BASE}/activity-service/activity/activityTypes/simple`);
    expect(types.map((t) => t.key)).toContain("running");
  });

  it("downloads the activity file as bytes", async () => {
    const { fetch, calls } = fakeFetch(new Response(new Uint8Array([80, 75, 3, 4]), { status: 200 }));
    const bytes = await createGarminClient({ fetch }).downloadActivityFile("tok", 42);
    expect(calls[0].url).toBe(`${BASE}/download-service/files/activity/42`);
    expect(Array.from(new Uint8Array(bytes))).toEqual([80, 75, 3, 4]);
  });
});

describe("error mapping", () => {
  it("maps 429 to GarminRateLimitError with the Retry-After seconds", async () => {
    const { fetch } = fakeFetch(new Response("", { status: 429, headers: { "retry-after": "30" } }));
    const error = await createGarminClient({ fetch }).listActivities("tok", {}).catch((e: unknown) => e);
    expect(error).toBeInstanceOf(GarminRateLimitError);
    expect((error as GarminRateLimitError).retryAfterMs).toBe(30_000);
  });

  it("maps 429 without Retry-After to a rate-limit error with no delay", async () => {
    const { fetch } = fakeFetch(new Response("", { status: 429 }));
    const error = (await createGarminClient({ fetch }).listActivities("tok", {}).catch((e: unknown) => e)) as GarminRateLimitError;
    expect(error).toBeInstanceOf(GarminRateLimitError);
    expect(error.retryAfterMs).toBeUndefined();
  });

  it("maps other statuses to GarminHttpError, with the method and path but not the body", async () => {
    const { fetch } = fakeFetch(new Response("secret body text", { status: 500 }));
    const error = (await createGarminClient({ fetch }).getActivity("tok", 7).catch((e: unknown) => e)) as GarminHttpError;
    expect(error).toBeInstanceOf(GarminHttpError);
    expect(error.status).toBe(500);
    expect(error.message).toContain("GET /activity-service/activity/7");
    expect(error.message).not.toContain("secret body");
  });

  it("maps a failed request to GarminNetworkError without the underlying message", async () => {
    const { fetch } = fakeFetch(new TypeError("getaddrinfo ENOTFOUND personal.connectapi.garmin.com"));
    const error = await createGarminClient({ fetch }).getToken("k").catch((e: unknown) => e);
    expect(error).toBeInstanceOf(GarminNetworkError);
    expect(String(error)).not.toContain("ENOTFOUND");
  });

  it("reports a body it cannot read as a GarminError", async () => {
    const { fetch } = fakeFetch(new Response("not json", { status: 200 }));
    await expect(createGarminClient({ fetch }).listActivities("tok", {})).rejects.toBeInstanceOf(GarminError);
  });

  it("uses a custom base URL without a trailing slash", async () => {
    const { fetch, calls } = fakeFetch(json([]));
    await createGarminClient({ fetch, baseUrl: "https://example.test/" }).listActivities("tok", {});
    expect(calls[0].url.startsWith("https://example.test/activitylist-service")).toBe(true);
  });
});

describe("parseRetryAfter", () => {
  it("reads seconds", () => {
    expect(parseRetryAfter("5")).toBe(5_000);
    expect(parseRetryAfter(" 120 ")).toBe(120_000);
  });

  it("reads an HTTP date relative to now, never negative", () => {
    const now = Date.parse("2026-12-20T10:00:00Z");
    expect(parseRetryAfter("Sun, 20 Dec 2026 10:01:00 GMT", now)).toBe(60_000);
    expect(parseRetryAfter("Sun, 20 Dec 2026 09:00:00 GMT", now)).toBe(0);
  });

  it("returns undefined for a missing or unreadable value", () => {
    expect(parseRetryAfter(null)).toBeUndefined();
    expect(parseRetryAfter("")).toBeUndefined();
    expect(parseRetryAfter("soon")).toBeUndefined();
  });
});

describe("jwtExpiryMs", () => {
  it("reads exp as milliseconds", () => {
    expect(jwtExpiryMs(jwt(1_700_000_000))).toBe(1_700_000_000_000);
  });

  it("returns undefined for anything that is not a JWT with a numeric exp", () => {
    expect(jwtExpiryMs("not-a-jwt")).toBeUndefined();
    expect(jwtExpiryMs("a.b.c")).toBeUndefined();
    expect(jwtExpiryMs(`x.${Buffer.from('{"exp":"soon"}').toString("base64url")}.y`)).toBeUndefined();
  });
});
