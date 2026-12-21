import { describe, expect, it, vi } from "vitest";

// The wrappers only forward to callFunction. This checks the name and input reach it unchanged.
const callFunction = vi.fn(async (_app: unknown, name: string, input: unknown) => ({ name, input }));
vi.mock("./data", () => ({ callFunction }));

const { callCoaching, callRaceDay } = await import("./callables");
const app = { name: "test-app" } as never;

describe("typed callable wrappers", () => {
  it("send the callable name and input to callFunction", async () => {
    const result = await callCoaching(app, "createInvitation", { athleteLabel: "Sam" });
    expect(callFunction).toHaveBeenLastCalledWith(app, "createInvitation", { athleteLabel: "Sam" });
    expect(result).toEqual({ name: "createInvitation", input: { athleteLabel: "Sam" } });
  });

  it("work for other domains too", async () => {
    await callRaceDay(app, "getRacePublic", { linkId: "abc" });
    expect(callFunction).toHaveBeenLastCalledWith(app, "getRacePublic", { linkId: "abc" });
  });
});
