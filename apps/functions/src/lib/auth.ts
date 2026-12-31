// Who is calling, and whether they may. The site has one owner: the account that holds the `owner` custom claim, which
// the grant-owner script sets. The database rules read the same claim, so both checks agree. The claim is in the caller's
// ID token, so a claim that is removed applies once that token is refreshed.
import { permissionDenied, unauthenticated } from "./errors";

/** Who may call a callable: anyone, or only the owner. */
export type Access = "public" | "owner";

/** The caller once checked. `uid` is absent for a public callable with no one signed in. */
export type Caller = { uid?: string };

/** The part of a callable request the checks read. The real request has more fields; this is all they use. */
export type AuthRequest = { auth?: { uid: string; token?: { [claim: string]: unknown } } };

/** The signed-in user's uid. Throws unauthenticated when there is none. */
export function requireAuth(request: AuthRequest): string {
  const uid = request.auth?.uid;
  if (!uid) throw unauthenticated();
  return uid;
}

/** The signed-in owner. Throws unauthenticated when nobody is signed in, and permission-denied for anyone else. */
export function requireOwner(request: AuthRequest): Caller {
  const uid = requireAuth(request);
  if (request.auth?.token?.owner !== true) throw permissionDenied("Only the owner of this site can do that.");
  return { uid };
}

/** Check a callable's access rule. The rule is the one each callable declares in policy.ts. */
export function authorize(request: AuthRequest, access: Access): Caller {
  if (access === "public") return { uid: request.auth?.uid };
  return requireOwner(request);
}
