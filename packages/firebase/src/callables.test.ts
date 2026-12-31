import { describe, expect, it, vi } from "vitest";

// The wrappers only forward to callFunction. This checks the name and input reach it unchanged.
const callFunction = vi.fn(async (_app: unknown, name: string, input: unknown) => ({ name, input }));
vi.mock("./data", () => ({ callFunction }));

const { callRaceDay } = await import("./callables");
const app = { name: "test-app" } as never;

describe("typed callable wrappers", () => {
  it("send the callable name and input to callFunction", async () => {
    await callRaceDay(app, "getRacePublic", { linkId: "abc" });
    expect(callFunction).toHaveBeenLastCalledWith(app, "getRacePublic", { linkId: "abc" });
  });
});
