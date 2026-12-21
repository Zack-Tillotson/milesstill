// An in-memory stand-in for the Realtime Database, for the training adapter's tests. It keeps the database's
// rules that matter here: a value is plain JSON (an `undefined` is refused), a range is by key, an empty node
// does not exist, and a subscriber is sent the value on subscribe and after each write.
import type { TrainingStore, Unsubscribe } from "./store";

type Node = unknown;

export type FakeTrainingStore = TrainingStore & {
  /** The value at a path, for assertions. */
  get(path: string): unknown;
  /** Every path written, in order. */
  writes: string[];
};

function segments(path: string): string[] {
  return path.split("/").filter((part) => part.length > 0);
}

function valueAt(root: Node, path: string): Node {
  let node: Node = root;
  for (const part of segments(path)) {
    if (typeof node !== "object" || node === null || !(part in node)) return null;
    node = (node as Record<string, Node>)[part];
  }
  return node === undefined ? null : node;
}

function assertJson(value: unknown, at: string): void {
  if (value === undefined) throw new Error(`The database refused an undefined value at ${at}.`);
  if (typeof value === "object" && value !== null) {
    for (const [key, child] of Object.entries(value)) assertJson(child, `${at}/${key}`);
  }
}

/** Removes a path, and any parent left empty, as the database does. */
function removeAt(root: Record<string, Node>, parts: string[]): void {
  const [head, ...rest] = parts;
  if (head === undefined) return;
  if (rest.length === 0) {
    delete root[head];
    return;
  }
  const child = root[head];
  if (typeof child !== "object" || child === null) return;
  removeAt(child as Record<string, Node>, rest);
  if (Object.keys(child).length === 0) delete root[head];
}

function setAt(root: Record<string, Node>, parts: string[], value: unknown): void {
  let node = root;
  parts.slice(0, -1).forEach((part) => {
    if (typeof node[part] !== "object" || node[part] === null) node[part] = {};
    node = node[part] as Record<string, Node>;
  });
  node[parts[parts.length - 1]] = structuredClone(value);
}

export function createFakeTrainingStore(initial: Record<string, unknown> = {}): FakeTrainingStore {
  const root: Record<string, Node> = structuredClone(initial);
  const listeners = new Set<() => void>();
  let keys = 0;
  const writes: string[] = [];

  const notify = () => listeners.forEach((listener) => listener());

  function subscribeWith(read: () => unknown, onData: (value: unknown) => void): Unsubscribe {
    let active = true;
    const send = () => {
      if (active) onData(structuredClone(read()));
    };
    listeners.add(send);
    queueMicrotask(send);
    return () => {
      active = false;
      listeners.delete(send);
    };
  }

  const rangeOf = (path: string, from: string, to: string): unknown => {
    const node = valueAt(root, path);
    if (typeof node !== "object" || node === null) return null;
    const inside = Object.entries(node).filter(([key]) => key >= from && key <= to);
    return inside.length === 0 ? null : Object.fromEntries(inside);
  };

  return {
    writes,
    get: (path) => structuredClone(valueAt(root, path)),

    async read(path) {
      return structuredClone(valueAt(root, path));
    },
    async readRange(path, from, to) {
      return structuredClone(rangeOf(path, from, to));
    },
    subscribe(path, onData) {
      return subscribeWith(() => valueAt(root, path), onData);
    },
    subscribeRange(path, from, to, onData) {
      return subscribeWith(() => rangeOf(path, from, to), onData);
    },
    async write(path, value) {
      writes.push(path);
      if (value === null) removeAt(root, segments(path));
      else {
        assertJson(value, path);
        setAt(root, segments(path), value);
      }
      notify();
    },
    newKey() {
      keys += 1;
      return `key-${keys}`;
    },
  };
}
