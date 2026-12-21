// The few database operations the messaging adapter needs. The real one wraps the Firebase Realtime Database; the tests
// use a fake with the same shape, so the mapping logic (records in, records out) is tested without the emulator.
import { get, limitToLast, onValue, push, query, ref, update, type Database } from "firebase/database";

export type MessagingStore = {
  /** A new unique child key under a path. Writes nothing. */
  newKey(path: string): string;
  /** The value at a path, once. */
  read(path: string): Promise<unknown>;
  /** The value at a path, live. With a limit, only the last `limit` children. Returns the unsubscribe. */
  watch(
    path: string,
    options: { limit?: number },
    deliver: (value: unknown) => void,
    fail: (error: Error) => void,
  ): () => void;
  /** Writes several values in one atomic update. Keys are paths from the database root. */
  write(values: Record<string, unknown>): Promise<void>;
};

export function databaseStore(db: Database): MessagingStore {
  return {
    newKey(path) {
      const key = push(ref(db, path)).key;
      if (!key) throw new Error(`Could not make a key under ${path}.`);
      return key;
    },
    async read(path) {
      const snapshot = await get(ref(db, path));
      return snapshot.val();
    },
    watch(path, options, deliver, fail) {
      const base = ref(db, path);
      const target = options.limit ? query(base, limitToLast(options.limit)) : base;
      return onValue(
        target,
        (snapshot) => deliver(snapshot.val()),
        (error) => fail(error),
      );
    },
    write(values) {
      return update(ref(db), values);
    },
  };
}
