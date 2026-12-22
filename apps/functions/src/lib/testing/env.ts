// A test environment: a fake database, a fake Auth, a clock the test moves, and sequential UUIDs.
// Handlers run through `handle(request, env.deps)`, so every access check, input check, and write runs.
import { randomBytes } from "node:crypto";
import { createGarminClient, type FetchLike } from "@milesstill/garmin/client";
import type { Deps } from "../deps";
import { FakeAuth } from "./fakeAuth";
import { FakeDatabase } from "./fakeDatabase";
import type { Role } from "@milesstill/identity";
import { userProfilePath, userRolesPath, userStatusPath } from "@milesstill/firebase/paths";

/** A UUID v4 shape for the n-th generated id. */
export function uuidFor(n: number): string {
  return `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
}

export type TestEnv = {
  db: FakeDatabase;
  auth: FakeAuth;
  deps: Deps;
  /** Moves the clock forward by `ms`. */
  advance(ms: number): void;
  /** Sets the clock. */
  setNow(ms: number): void;
  now(): number;
};

export const T0 = Date.UTC(2027, 0, 10, 12, 0, 0);

/** A Garmin that accepts every key and gives a token. Tests that need a refusal pass their own fetch. */
export const acceptingGarminFetch: FetchLike = async () => new Response("test-access-token", { status: 200 });

export function testEnv(startMs: number = T0, options: { garminFetch?: FetchLike } = {}): TestEnv {
  const db = new FakeDatabase();
  const auth = new FakeAuth();
  let clock = startMs;
  let counter = 0;
  const key = randomBytes(32);
  const deps: Deps = {
    db,
    auth,
    // A link that names the object and the expiry, so a test can read both back.
    storage: { signedReadUrl: async (path, expiresAt) => `https://signed.test/${path}?expires=${expiresAt}` },
    now: () => clock,
    newId: () => uuidFor(++counter),
    garminDataKey: () => key,
    garmin: createGarminClient({ fetch: options.garminFetch ?? acceptingGarminFetch }),
  };
  return {
    db,
    auth,
    deps,
    advance: (ms) => {
      clock += ms;
    },
    setNow: (ms) => {
      clock = ms;
    },
    now: () => clock,
  };
}

/**
 * Creates an account: the Auth record, the profile, and the roles and status in the database. The
 * claims are not set; a test that needs them calls `syncClaims` or a callable that sets them.
 */
export function seedAccount(
  env: TestEnv,
  uid: string,
  options: { roles?: Role[]; status?: "active" | "suspended" | "pending"; displayName?: string; email?: string; profile?: boolean } = {},
): void {
  const email = options.email ?? `${uid}@example.com`;
  env.auth.addUser({ uid, displayName: options.displayName, email });
  if (options.profile !== false) {
    env.db.seed(userProfilePath(uid), { displayName: options.displayName ?? uid, email, createdAt: T0 });
  }
  if (options.roles && options.roles.length > 0) env.db.seed(userRolesPath(uid), options.roles);
  if (options.status) env.db.seed(userStatusPath(uid), options.status);
}

/** A request signed in as `uid`. A null uid is an anonymous request. */
export function asUser(uid: string | null, data: unknown = {}): { auth?: { uid: string }; data: unknown } {
  return uid === null ? { data } : { auth: { uid }, data };
}
