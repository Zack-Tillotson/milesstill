// A typed client for the four Garmin Personal API endpoints Miles Still uses, plus the token endpoint
// (docs/garmin/personal-api.openapi.json, docs/garmin/README.md). It takes `fetch` as a parameter, so
// it runs in the browser, in Cloud Functions, and in tests with a fake. It holds no state: the caller
// passes the key or the access token on each call. Nothing is cached (ADR-004: a new token each run).
import type { ActivitySummaryDTO, SimpleActivityTypeDTO, SummarizedActivityDTO } from "./types";
import { GarminAuthError, GarminError, GarminHttpError, GarminNetworkError, GarminRateLimitError } from "./errors";
import { jwtExpiryMs } from "./jwt";

/** Garmin's Personal API host (the spec's first server). */
export const GARMIN_BASE_URL = "https://personal.connectapi.garmin.com";

export type FetchLike = (input: string, init?: RequestInit) => Promise<Response>;

export type GarminToken = {
  accessToken: string;
  /** Epoch milliseconds, read from the JWT `exp` claim, when readable. */
  expiresAt?: number;
};

/** The query options of the activity search that this client sends (the spec defines more). */
export type ActivitySearchQuery = {
  /** Inclusive, on the activity's local start date, YYYY-MM-DD. */
  startDate?: string;
  endDate?: string;
  /** Zero-based offset of the first activity. */
  start?: number;
  /** Page size. */
  limit?: number;
  /** A parent activity type key, such as "running". */
  activityType?: string;
  activitySubType?: string;
  sortOrder?: "asc" | "desc";
  excludeChildren?: boolean;
  favorite?: -1 | 0 | 1;
};

export type GarminClient = {
  /** POST the Personal API key and get a 24-hour access token. Throws GarminAuthError if the key is refused. */
  getToken(apiKey: string): Promise<GarminToken>;
  /** GET /activitylist-service/activities/search/activities. */
  listActivities(accessToken: string, query: ActivitySearchQuery): Promise<SummarizedActivityDTO[]>;
  /** GET /activity-service/activity/{activityId}. */
  getActivity(accessToken: string, activityId: number): Promise<ActivitySummaryDTO>;
  /** GET /activity-service/activity/activityTypes/simple. */
  getActivityTypes(accessToken: string): Promise<SimpleActivityTypeDTO[]>;
  /** GET /download-service/files/activity/{activityId}. The original file, as a ZIP. */
  downloadActivityFile(accessToken: string, activityId: number): Promise<ArrayBuffer>;
};

const PATHS = {
  token: "/personalapitoken-service/personal-api/personal-api-key/token",
  search: "/activitylist-service/activities/search/activities",
  activity: (id: number) => `/activity-service/activity/${id}`,
  activityTypes: "/activity-service/activity/activityTypes/simple",
  download: (id: number) => `/download-service/files/activity/${id}`,
} as const;

export function createGarminClient(options: { fetch: FetchLike; baseUrl?: string }): GarminClient {
  const base = (options.baseUrl ?? GARMIN_BASE_URL).replace(/\/+$/, "");
  const doFetch = options.fetch;

  async function send(method: "GET" | "POST", path: string, headers: Record<string, string>, query?: URLSearchParams): Promise<Response> {
    const search = query?.toString() ?? "";
    const url = base + path + (search ? `?${search}` : "");
    let response: Response;
    try {
      response = await doFetch(url, { method, headers });
    } catch {
      // The underlying message is dropped. It is rarely useful to the athlete, and it is not needed here.
      throw new GarminNetworkError();
    }
    if (!response.ok) throw mapStatus(response, method, path);
    return response;
  }

  return {
    async getToken(apiKey) {
      const response = await send("POST", PATHS.token, { Authorization: `ApiKey ${apiKey}`, Accept: "text/plain" });
      const accessToken = (await readText(response)).trim();
      if (accessToken.length === 0) throw new GarminError("Garmin returned an empty token.");
      const expiresAt = jwtExpiryMs(accessToken);
      return expiresAt === undefined ? { accessToken } : { accessToken, expiresAt };
    },

    async listActivities(accessToken, query) {
      const params = new URLSearchParams();
      for (const [name, value] of Object.entries(query)) {
        if (value !== undefined) params.set(name, String(value));
      }
      const response = await send("GET", PATHS.search, bearer(accessToken), params);
      const body = await readJson(response);
      if (!Array.isArray(body)) throw new GarminError("Garmin sent an activity list in an unexpected shape.");
      return body as SummarizedActivityDTO[];
    },

    async getActivity(accessToken, activityId) {
      const response = await send("GET", PATHS.activity(validId(activityId)), bearer(accessToken));
      return (await readJson(response)) as ActivitySummaryDTO;
    },

    async getActivityTypes(accessToken) {
      const response = await send("GET", PATHS.activityTypes, bearer(accessToken));
      const body = await readJson(response);
      if (!Array.isArray(body)) throw new GarminError("Garmin sent activity types in an unexpected shape.");
      return body as SimpleActivityTypeDTO[];
    },

    async downloadActivityFile(accessToken, activityId) {
      const response = await send("GET", PATHS.download(validId(activityId)), bearer(accessToken));
      return response.arrayBuffer();
    },
  };
}

function bearer(accessToken: string): Record<string, string> {
  return { Authorization: `Bearer ${accessToken}`, Accept: "application/json" };
}

function validId(activityId: number): number {
  if (!Number.isSafeInteger(activityId) || activityId <= 0) throw new GarminError("Garmin activity ids are positive integers.");
  return activityId;
}

/** Map a non-success response to a typed error. The body is never read into the message. */
function mapStatus(response: Response, method: string, path: string): GarminError {
  const { status } = response;
  if (status === 401 || status === 403) return new GarminAuthError(status);
  if (status === 429) return new GarminRateLimitError(parseRetryAfter(response.headers.get("retry-after")));
  return new GarminHttpError(status, `Garmin answered HTTP ${status} to ${method} ${path}.`);
}

/** Retry-After is either a number of seconds or an HTTP date. Returns milliseconds, or undefined. */
export function parseRetryAfter(value: string | null, now: number = Date.now()): number | undefined {
  if (value === null || value.trim() === "") return undefined;
  const trimmed = value.trim();
  if (/^\d+$/.test(trimmed)) return Number(trimmed) * 1000;
  const date = Date.parse(trimmed);
  return Number.isFinite(date) ? Math.max(0, date - now) : undefined;
}

async function readJson(response: Response): Promise<unknown> {
  try {
    return await response.json();
  } catch {
    throw new GarminError("Garmin sent a response the app cannot read.");
  }
}

async function readText(response: Response): Promise<string> {
  try {
    return await response.text();
  } catch {
    throw new GarminError("Garmin sent a response the app cannot read.");
  }
}
