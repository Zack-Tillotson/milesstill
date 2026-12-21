// The Admin layer the callables use, described as the small surface they need. The real Admin SDK
// satisfies these types. Tests use the in-memory fakes in ./testing, so the handlers run without an
// emulator. Nothing else in the functions package reaches the Admin SDK directly.
import { randomUUID } from "node:crypto";
import { adminAuth, adminDb } from "./admin";
import { createGarminClient, type GarminClient } from "@milestill/garmin/client";
import { garminDataKeyFromEnv } from "./garminCrypto";

export interface SnapshotLike {
  val(): any;
  exists(): boolean;
}

export interface TransactionResultLike {
  committed: boolean;
  snapshot: SnapshotLike;
}

/** A query that reads a node's children. The result is the matching children, or null when none match. */
export interface QueryResultLike {
  get(): Promise<SnapshotLike>;
}

export interface KeyQueryLike {
  startAt(value: string): { endAt(value: string): QueryResultLike };
  /** The last `count` children by key. Push keys sort by time, so for a push-keyed list this is the newest. */
  limitToLast(count: number): QueryResultLike;
}

export interface ChildQueryLike {
  /** The children whose field equals the value. */
  equalTo(value: string): QueryResultLike;
}

export interface RefLike {
  get(): Promise<SnapshotLike>;
  set(value: unknown): Promise<unknown>;
  /** Merges the fields. A `null` value removes that field. Keys may be relative paths. */
  update(values: Record<string, unknown>): Promise<unknown>;
  remove(): Promise<unknown>;
  /** Runs `update` on the current value. Returning `undefined` aborts the write. */
  transaction(update: (current: any) => unknown): Promise<TransactionResultLike>;
  orderByKey(): KeyQueryLike;
  orderByChild(field: string): ChildQueryLike;
}

export interface DatabaseLike {
  ref(path?: string): RefLike;
}

export type AuthUser = { uid: string; displayName?: string; email?: string };

export interface AuthLike {
  /** Throws an error with code `auth/user-not-found` when the account does not exist. */
  getUser(uid: string): Promise<AuthUser>;
  setCustomUserClaims(uid: string, claims: object): Promise<void>;
  revokeRefreshTokens(uid: string): Promise<void>;
}

/** Everything a callable reads or writes outside its own input. */
export type Deps = {
  db: DatabaseLike;
  auth: AuthLike;
  /** Epoch milliseconds. */
  now(): number;
  /** A new UUID v4 for a record id. */
  newId(): string;
  /** The 32-byte key that encrypts Garmin keys (see garminCrypto.ts). Read only when it is needed. */
  garminDataKey(): Buffer;
  /** The Garmin Personal API client. Tests pass one built on a fake fetch. */
  garmin: GarminClient;
};

/** The deps a deployed function uses: the Admin SDK, the real clock, and the key from the environment. */
export function productionDeps(): Deps {
  return {
    db: adminDb() as unknown as DatabaseLike,
    auth: adminAuth() as unknown as AuthLike,
    now: () => Date.now(),
    newId: () => randomUUID(),
    garminDataKey: garminDataKeyFromEnv,
    garmin: createGarminClient({ fetch: (url: string, init?: RequestInit) => globalThis.fetch(url, init) }),
  };
}
