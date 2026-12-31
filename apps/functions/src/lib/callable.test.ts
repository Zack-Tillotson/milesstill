import { describe, expect, it } from "vitest";
import { callableDefiner } from "./callable";
import { testEnv, asUser, asVisitor, seedAccount, expectCode } from "./testing";

type Contract = { ping: { input: { n: number }; output: { n: number } } };
const define = callableDefiner<Contract>();

describe("callableDefiner", () => {
  it("builds a Functions callable that carries a handle for tests", () => {
    const ping = define("ping", {
      access: "public",
      parse: (data) => ({ n: Number((data as { n: unknown }).n) }),
      run: async ({ n }) => ({ n: n + 1 }),
    });
    expect(typeof ping).toBe("function");
    expect(ping.contractName).toBe("ping");
    expect(typeof ping.handle).toBe("function");
  });

  it("runs the access check, then the input check, then the work", async () => {
    const env = testEnv();
    const order: string[] = [];
    const ping = define("ping", {
      access: "owner",
      parse: (data) => {
        order.push("parse");
        return { n: Number((data as { n: unknown }).n) };
      },
      run: async ({ n }) => {
        order.push("run");
        return { n };
      },
    });

    // Refused before the input is read: parse never runs.
    seedAccount(env, "v1", {});
    await expectCode(ping.handle(asVisitor("v1", { n: 1 }), env.deps), "permission-denied");
    expect(order).toEqual([]);

    seedAccount(env, "o1", { owner: true });
    await expect(ping.handle(asUser("o1", { n: 4 }), env.deps)).resolves.toEqual({ n: 4 });
    expect(order).toEqual(["parse", "run"]);
  });
});
