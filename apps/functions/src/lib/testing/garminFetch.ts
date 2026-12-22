// A fake `fetch` for the Garmin client. It answers the token endpoint and the activity search the way Garmin
// does for the paths the import uses, honours the search's date range, and records each call (so a test can check
// that the key went only in the Authorization header). Not bundled.
import type { FetchLike } from "@milesstill/garmin/client";

export type FakeActivity = { activityId: number; startTimeLocal: string; activityType: { typeKey: string }; [key: string]: unknown };

export type FakeGarminOptions = {
  /** Activities the search returns (filtered by startDate and endDate, as Garmin filters). */
  activities?: readonly FakeActivity[];
  /** Answers the token call for the key it was given. Default: an access token. Return a Response to refuse it. */
  token?: (apiKey: string) => Response;
  /** Answers each search page. Default: the filtered activities. Return a Response to fail it. */
  search?: () => Response;
};

export type FakeGarminCall = { url: string; method: string; authorization?: string };

export function fakeGarminFetch(options: FakeGarminOptions = {}): { fetch: FetchLike; calls: FakeGarminCall[] } {
  const calls: FakeGarminCall[] = [];
  const fetch: FetchLike = async (url, init) => {
    const headers = new Headers(init?.headers);
    calls.push({ url, method: init?.method ?? "GET", authorization: headers.get("authorization") ?? undefined });
    if (url.includes("/personal-api-key/token")) {
      const apiKey = (headers.get("authorization") ?? "").replace(/^ApiKey /, "");
      return options.token ? options.token(apiKey) : new Response("header.eyJleHAiOjE3OTk5OTk5OTl9.signature", { status: 200 });
    }
    if (url.includes("/activitylist-service/activities/search/activities")) {
      if (options.search) return options.search();
      const params = new URL(url).searchParams;
      const from = params.get("startDate") ?? "0000-00-00";
      const to = params.get("endDate") ?? "9999-12-31";
      const matching = (options.activities ?? []).filter((activity) => {
        const day = activity.startTimeLocal.slice(0, 10);
        return day >= from && day <= to;
      });
      const start = Number(params.get("start") ?? 0);
      const limit = Number(params.get("limit") ?? 99);
      return Response.json(matching.slice(start, start + limit));
    }
    return new Response("not found", { status: 404 });
  };
  return { fetch, calls };
}

/** The Garmin activity fixture, as the search returns it (packages/garmin/fixtures/activity-search.json). */
export async function loadActivityFixture(): Promise<FakeActivity[]> {
  const { readFile } = await import("node:fs/promises");
  const text = await readFile(new URL("../../../../../packages/garmin/fixtures/activity-search.json", import.meta.url), "utf8");
  return JSON.parse(text) as FakeActivity[];
}
