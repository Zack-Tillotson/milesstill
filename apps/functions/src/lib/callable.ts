// Defines one callable: its access rule, its input check, and its work. Every callable in src/callables
// is built here, so the auth, role, and validation order is the same for all of them.
import { onCall } from "firebase-functions/v2/https";
import type { CallableContract } from "@milestill/shared";
import { authorize, type Access, type Caller } from "./auth";
import { unimplemented } from "./errors";

export type CallableOptions<C extends CallableContract, N extends keyof C & string> = {
  access: Access;
  /** Checks the raw data and returns the typed input. Throws invalid-argument on bad input. */
  parse: (data: unknown) => C[N]["input"];
  /**
   * The real work. Omit it while the callable is a stub: the callable then throws unimplemented
   * after the access and input checks, so a client sees the right error for each stage.
   */
  run?: (input: C[N]["input"], caller: Caller) => Promise<C[N]["output"]>;
};

/** Returns a `define` function bound to one domain's contract, so every name and type is checked. */
export function callableDefiner<C extends CallableContract>() {
  return function define<N extends keyof C & string>(name: N, options: CallableOptions<C, N>) {
    return onCall(async (request) => {
      const caller = await authorize(request, options.access);
      const input = options.parse(request.data);
      if (!options.run) throw unimplemented(name);
      return options.run(input, caller);
    });
  };
}
