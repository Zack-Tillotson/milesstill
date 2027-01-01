// The few database operations the wellbeing adapter needs. The real one wraps the Firebase Realtime Database; the tests use a
// fake with the same shape, so the mapping logic (records in, records out) is tested without the emulator.
import { endAt, get, onValue, orderByKey, push, query, ref, startAt, update, type Database } from "firebase/database";

export type WellbeingStore = {
  /** A new unique child key under a path. Writes nothing. */
  newKey(path: string): string;
  /** The value at a path, once. */
  read(path: string): Promise<unknown>;
  /** The value at a path, live. Returns the unsubscribe. */
  watch(path: string, deliver: (value: unknown) => void, fail: (error: Error) => void): () => void;
  /** The children of a path whose keys (dates) fall between `from` and `to`, both included, live. Returns the unsubscribe. */
  watchRange(path: string, from: string, to: string, deliver: (value: unknown) => void, fail: (error: Error) => void): () => void;
  /** Writes several values in one atomic update. Keys are paths from the database root. */
  write(values: Record<string, unknown>): Promise<void>;
};

export function databaseStore(db: Database): WellbeingStore {
  return {
    newKey(path) {
      const key = push(ref(db, path)).key;
      if (!key) throw new Error(`Could not make a key under ${path}.`);
      return key;
    },
    async read(path) {
      return (await get(ref(db, path))).val();
    },
    watch(path, deliver, fail) {
      return onValue(
        ref(db, path),
        (snapshot) => deliver(snapshot.val()),
        (error) => fail(error),
      );
    },
    watchRange(path, from, to, deliver, fail) {
      return onValue(
        query(ref(db, path), orderByKey(), startAt(from), endAt(to)),
        (snapshot) => deliver(snapshot.val()),
        (error) => fail(error),
      );
    },
    write(values) {
      return update(ref(db), values);
    },
  };
}
