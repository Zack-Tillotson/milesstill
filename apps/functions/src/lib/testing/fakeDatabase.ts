// An in-memory stand-in for the Realtime Database operations the callables use: get, set, update,
// remove, transaction, and an ordered key range. It follows the database's rules where a handler could
// get them wrong: `undefined` is refused, `null` removes, an empty object or list is not stored, keys
// may not contain . # $ [ ] or /, and an update is all or nothing.
import type { ChildQueryLike, DatabaseLike, KeyQueryLike, RefLike, SnapshotLike, TransactionResultLike } from "../deps";

const FORBIDDEN = /[.#$[\]]/;

function segmentsOf(path: string): string[] {
  const segments = path.split("/").filter((segment) => segment.length > 0);
  for (const segment of segments) {
    if (FORBIDDEN.test(segment)) throw new Error(`Invalid database key: ${segment}`);
  }
  return segments;
}

function copy<T>(value: T): T {
  return value === undefined ? value : structuredClone(value);
}

function assertNoUndefined(value: unknown, where = "value"): void {
  if (value === undefined) throw new Error(`First argument contains undefined in ${where}.`);
  if (value !== null && typeof value === "object") {
    for (const [key, entry] of Object.entries(value)) assertNoUndefined(entry, `${where}/${key}`);
  }
}

/** Storage is an object tree. A missing value reads as null, as it does in the Admin SDK. */
export class FakeDatabase implements DatabaseLike {
  private tree: Record<string, unknown> = {};

  ref(path = ""): RefLike {
    return new FakeRef(this, segmentsOf(path));
  }

  /** Reads a value for an assertion. Returns null when nothing is stored there. */
  value(path: string): any {
    return this.read(segmentsOf(path));
  }

  /** Writes a value directly, for seeding a test. Same rules as a set. */
  seed(path: string, value: unknown): void {
    this.write(segmentsOf(path), value);
  }

  read(segments: readonly string[]): any {
    let node: unknown = this.tree;
    for (const segment of segments) {
      if (node === null || typeof node !== "object") return null;
      node = (node as Record<string, unknown>)[segment];
    }
    return node === undefined ? null : copy(node);
  }

  write(segments: readonly string[], value: unknown): void {
    assertNoUndefined(value);
    if (segments.length === 0) {
      this.tree = value === null || typeof value !== "object" ? {} : (copy(value) as Record<string, unknown>);
      return;
    }
    const stored = normalize(value);
    const parent = segments.slice(0, -1);
    const last = segments[segments.length - 1];
    let node: Record<string, unknown> = this.tree;
    const chain: Array<[Record<string, unknown>, string]> = [];
    for (const segment of parent) {
      const next = node[segment];
      if (next === undefined || next === null || typeof next !== "object") {
        if (stored === undefined) return; // removing under a missing parent changes nothing
        node[segment] = {};
      }
      chain.push([node, segment]);
      node = node[segment] as Record<string, unknown>;
    }
    if (stored === undefined) {
      delete node[last];
    } else {
      node[last] = stored;
    }
    // Empty containers are not kept, as in the database.
    for (let i = chain.length - 1; i >= 0; i--) {
      const [owner, key] = chain[i];
      const child = owner[key] as Record<string, unknown>;
      if (child && Object.keys(child).length === 0) delete owner[key];
    }
  }
}

/** What the database would keep: no nulls, and no empty objects or lists, at any depth. */
function normalize(value: unknown): unknown {
  if (value === null || value === undefined) return undefined;
  if (Array.isArray(value)) {
    const items = value.map((entry) => normalize(entry));
    return items.length === 0 ? undefined : items;
  }
  if (typeof value === "object") {
    const entries = Object.entries(value)
      .map(([key, entry]) => [key, normalize(entry)] as const)
      .filter(([, entry]) => entry !== undefined);
    return entries.length === 0 ? undefined : Object.fromEntries(entries);
  }
  return value;
}

function snapshotOf(value: unknown): SnapshotLike {
  const stored = value === undefined ? null : value;
  return { val: () => copy(stored), exists: () => stored !== null };
}

class FakeRef implements RefLike {
  constructor(
    private readonly db: FakeDatabase,
    private readonly segments: readonly string[],
  ) {}

  async get(): Promise<SnapshotLike> {
    return snapshotOf(this.db.read(this.segments));
  }

  async set(value: unknown): Promise<void> {
    this.db.write(this.segments, value);
  }

  async update(values: Record<string, unknown>): Promise<void> {
    // Check every value first, then write them all: a bad value writes nothing.
    assertNoUndefined(values);
    const writes = Object.entries(values).map(([key, value]) => [[...this.segments, ...segmentsOf(key)], value] as const);
    for (const [segments, value] of writes) this.db.write(segments, value);
  }

  async remove(): Promise<void> {
    this.db.write(this.segments, null);
  }

  async transaction(update: (current: any) => unknown): Promise<TransactionResultLike> {
    const current = this.db.read(this.segments);
    const next = update(current);
    if (next === undefined) return { committed: false, snapshot: snapshotOf(this.db.read(this.segments)) };
    this.db.write(this.segments, next);
    return { committed: true, snapshot: snapshotOf(this.db.read(this.segments)) };
  }

  orderByKey(): KeyQueryLike {
    const db = this.db;
    const segments = this.segments;
    return {
      startAt: (from: string) => ({
        endAt: (to: string) => ({
          get: async () => {
            const node = db.read(segments) as Record<string, unknown> | null;
            const kept = Object.fromEntries(
              Object.entries(node ?? {}).filter(([key]) => key >= from && key <= to),
            );
            return snapshotOf(Object.keys(kept).length > 0 ? kept : null);
          },
        }),
      }),
      limitToLast: (count: number) => ({
        get: async () => {
          const node = db.read(segments) as Record<string, unknown> | null;
          const keys = Object.keys(node ?? {}).sort();
          const kept = Object.fromEntries(keys.slice(Math.max(0, keys.length - count)).map((key) => [key, (node as Record<string, unknown>)[key]]));
          return snapshotOf(Object.keys(kept).length > 0 ? kept : null);
        },
      }),
    };
  }

  orderByChild(field: string): ChildQueryLike {
    const db = this.db;
    const segments = this.segments;
    return {
      equalTo: (value: string) => ({
        get: async () => {
          const node = db.read(segments) as Record<string, unknown> | null;
          const kept = Object.fromEntries(
            Object.entries(node ?? {}).filter(([, child]) => child !== null && typeof child === "object" && (child as Record<string, unknown>)[field] === value),
          );
          return snapshotOf(Object.keys(kept).length > 0 ? kept : null);
        },
      }),
    };
  }
}
