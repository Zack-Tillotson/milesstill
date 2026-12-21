import { describe, expect, it } from "vitest";
import { callableDefiner } from "./callable";

// The definer adds no behaviour of its own beyond the stub error when `run` is missing. The full
// request path (auth, role, validation) is tested in auth.test.ts and validate.test.ts.
describe("callableDefiner", () => {
  it("builds a callable for a contract name", () => {
    type Contract = { ping: { input: { n: number }; output: { n: number } } };
    const define = callableDefiner<Contract>();
    const fn = define("ping", { access: "public", parse: () => ({ n: 1 }) });
    expect(typeof fn).toBe("function");
  });
});
