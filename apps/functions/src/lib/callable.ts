// Defines one callable: its access rule, its input check, and its work. Every callable in src/callables
// is built here, so the auth, role, and validation order is the same for all of them.
import { onCall } from "firebase-functions/v2/https";
import type { CallableContract } from "@milesstill/shared";
import { authorize, readAccountFrom, type AuthRequest, type Access, type Caller } from "./auth";
import { productionDeps, type Deps } from "./deps";

/** A request as a test or the deployed function sees it. */
export type CallRequest = AuthRequest & { data?: unknown };

export type CallableOptions<C extends CallableContract, N extends keyof C & string> = {
  access: Access;
  /** Checks the raw data and returns the typed input. Throws invalid-argument on bad input. */
  parse: (data: unknown) => C[N]["input"];
  /** The work. Runs after the access and input checks. It reads and writes through `deps`. */
  run: (input: C[N]["input"], caller: Caller, deps: Deps) => Promise<C[N]["output"]>;
};

/** The order every callable follows: access, then input, then the work. */
export async function invoke<C extends CallableContract, N extends keyof C & string>(
  options: CallableOptions<C, N>,
  request: CallRequest,
  deps: Deps,
): Promise<C[N]["output"]> {
  const caller = await authorize(request, options.access, readAccountFrom(deps.db));
  const input = options.parse(request.data);
  return options.run(input, caller, deps);
}

/** Returns a `define` function bound to one domain's contract, so every name and type is checked. */
export function callableDefiner<C extends CallableContract>() {
  return function define<N extends keyof C & string>(name: N, options: CallableOptions<C, N>) {
    // `handle` is the same callable without the Functions wrapper, so tests can call it with fake deps.
    const handle = (request: CallRequest, deps: Deps = productionDeps()): Promise<C[N]["output"]> =>
      invoke(options, request, deps).catch((error: unknown) => {
        // Refusals are expected, so they are not logged as errors. The log line names the callable and the error code,
        // with the first 8 characters of an invitation id: enough to match a record, not enough to use an invitation link.
        const data = request.data as { invitationId?: unknown } | null | undefined;
        const invitation = typeof data?.invitationId === "string" ? data.invitationId.slice(0, 8) : undefined;
        const code = (error as { code?: unknown } | null)?.code;
        console.warn(JSON.stringify({ callable: name, refused: typeof code === "string" ? code : "unknown", invitation }));
        throw error;
      });
    return Object.assign(
      onCall((request) => handle(request)),
      { contractName: name, handle },
    );
  };
}
