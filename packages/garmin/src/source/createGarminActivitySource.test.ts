import { describe, expect, it, vi } from "vitest";
import type { ActivitySource } from "@milesstill/training";
import { createGarminActivitySource } from "./createGarminActivitySource";
import { createGarminClient, type FetchLike } from "../client/client";
import { GarminAuthError } from "../client/errors";
import type { SummarizedActivityDTO } from "../client/types";
import activitySearch from "../../fixtures/activity-search.json";

const range = { from: "2026-12-14", to: "2026-12-20" } as const;
const jwt = (exp: number) => `${Buffer.from('{"alg":"none"}').toString("base64url")}.${Buffer.from(JSON.stringify({ exp })).toString("base64url")}.x`;

/** A client backed by a fake fetch. Routes by path, so the test does not depend on call order. */
function clientWith(routes: { token?: () => Response; search?: (start: number) => Response }) {
  const calls: string[] = [];
  const fetch: FetchLike = async (url) => {
    calls.push(url);
    if (url.includes("/personal-api-key/token")) return routes.token?.() ?? new Response(jwt(1_800_000_000), { status: 200 });
    if (url.includes("/activities/search/activities")) {
      const start = Number(new URL(url).searchParams.get("start") ?? 0);
      return routes.search?.(start) ?? new Response("[]", { status: 200 });
    }
    return new Response("unexpected", { status: 500 });
  };
  return { client: createGarminClient({ fetch }), calls };
}

const jsonResponse = (body: unknown) => new Response(JSON.stringify(body), { status: 200, headers: { "content-type": "application/json" } });

describe("createGarminActivitySource", () => {
  it("satisfies training's ActivitySource port", () => {
    const client = createGarminClient({ fetch: async () => new Response("[]") });
    const port: ActivitySource = createGarminActivitySource({ client, getKey: async () => "k" });
    expect(typeof port.listActivities).toBe("function");
  });

  it("returns running activities only, converted to meters, seconds, the local date, and the dominant zone", async () => {
    const { client } = clientWith({ search: () => jsonResponse(activitySearch) });
    const source = createGarminActivitySource({ client, getKey: async () => "key" });
    const activities = await source.listActivities(range);

    // The fixture has a road run, a late run, a trail run and a steady run. The ride, the swim, and the others are dropped.
    expect(activities.map((a) => a.externalId)).toEqual(["21000000001", "21000000003", "21000000004", "21000000005"]);

    const morning = activities[0];
    expect(morning).toMatchObject({
      externalId: "21000000001",
      name: "Morning run",
      date: "2026-12-18",
      startTime: Date.parse("2026-12-18T07:05:12Z"),
      distanceMetres: 10234.56,
      durationSeconds: 3012.4,
      zone: 2,
      zoneSeconds: [120.5, 2400, 450.2, 40, 2],
    });
  });

  it("takes the local calendar day, not the UTC day, for a run that started in the evening", async () => {
    const { client } = clientWith({ search: () => jsonResponse(activitySearch) });
    const late = (await createGarminActivitySource({ client, getKey: async () => "k" }).listActivities(range)).find(
      (a) => a.externalId === "21000000003",
    );
    // Local 19 December 22:40, which is 20 December in UTC.
    expect(late?.date).toBe("2026-12-19");
    expect(late?.startTime).toBe(Date.parse("2026-12-20T04:40:05Z"));
  });

  it("leaves out the zone when Garmin gives no heart-rate zone data", async () => {
    const { client } = clientWith({ search: () => jsonResponse(activitySearch) });
    const trail = (await createGarminActivitySource({ client, getKey: async () => "k" }).listActivities(range)).find(
      (a) => a.externalId === "21000000004",
    );
    expect(trail).toBeDefined();
    expect(trail?.zoneSeconds).toBeUndefined();
    expect(trail?.zone).toBeUndefined();
  });

  it("gets a token once from the key, and asks for running activities in the range", async () => {
    const { client, calls } = clientWith({ search: () => jsonResponse([]) });
    const getKey = vi.fn(async () => "key");
    await createGarminActivitySource({ client, getKey }).listActivities(range);
    expect(getKey).toHaveBeenCalledTimes(1);
    expect(calls.filter((url) => url.includes("/token"))).toHaveLength(1);
    const search = new URL(calls.find((url) => url.includes("/search/"))!);
    expect(search.searchParams.get("activityType")).toBe("running");
    expect(search.searchParams.get("startDate")).toBe("2026-12-14");
    expect(search.searchParams.get("endDate")).toBe("2026-12-20");
  });

  it("pages until a short page, so no activity is missed", async () => {
    const pageSize = 2;
    const pages = [
      [running("1"), running("2")],
      [running("3")],
    ];
    const { client, calls } = clientWith({ search: (start) => jsonResponse(pages[start / pageSize] ?? []) });
    const activities = await createGarminActivitySource({ client, getKey: async () => "k", pageSize }).listActivities(range);
    expect(activities.map((a) => a.externalId)).toEqual(["1", "2", "3"]);
    expect(calls.filter((url) => url.includes("/search/"))).toHaveLength(2);
  });

  it("fails rather than return a partial list when the range needs too many pages", async () => {
    const { client } = clientWith({ search: () => jsonResponse([running("1"), running("2")]) });
    const source = createGarminActivitySource({ client, getKey: async () => "k", pageSize: 2, maxPages: 2 });
    await expect(source.listActivities(range)).rejects.toThrow(/more than 2 pages/);
  });

  it("retries a rate-limited search, then succeeds", async () => {
    let searches = 0;
    const { client } = clientWith({
      search: () => {
        searches++;
        if (searches === 1) return new Response("", { status: 429, headers: { "retry-after": "7" } });
        return jsonResponse([running("9")]);
      },
    });
    const waits: number[] = [];
    const activities = await createGarminActivitySource({
      client,
      getKey: async () => "k",
      retry: { sleep: async (ms) => void waits.push(ms) },
    }).listActivities(range);
    expect(activities.map((a) => a.externalId)).toEqual(["9"]);
    expect(waits).toEqual([7_000]);
  });

  it("lets a refused key through as GarminAuthError, without retrying", async () => {
    const { client, calls } = clientWith({ token: () => new Response("", { status: 401 }) });
    const source = createGarminActivitySource({ client, getKey: async () => "bad", retry: { sleep: async () => undefined } });
    await expect(source.listActivities(range)).rejects.toBeInstanceOf(GarminAuthError);
    expect(calls.filter((url) => url.includes("/token"))).toHaveLength(1);
  });

  it("skips an activity with no usable start time rather than inventing one", async () => {
    const broken: SummarizedActivityDTO = { ...running("5"), startTimeLocal: "not a date", startTimeGMT: undefined, beginTimestamp: undefined };
    const { client } = clientWith({ search: () => jsonResponse([broken, running("6")]) });
    const activities = await createGarminActivitySource({ client, getKey: async () => "k" }).listActivities(range);
    expect(activities.map((a) => a.externalId)).toEqual(["6"]);
  });
});

/** A minimal running activity for paging tests. */
function running(id: string): SummarizedActivityDTO {
  return {
    activityId: Number(id),
    activityName: `Run ${id}`,
    startTimeLocal: "2026-12-16 06:00:00",
    startTimeGMT: "2026-12-16 06:00:00",
    activityType: { typeKey: "running", parentTypeId: 17 },
    distance: 5000,
    duration: 1500,
    hrTimeInZone_1: 0,
    hrTimeInZone_2: 900,
    hrTimeInZone_3: 600,
    hrTimeInZone_4: 0,
    hrTimeInZone_5: 0,
  };
}
