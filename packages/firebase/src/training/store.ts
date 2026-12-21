// The few database operations the training adapter uses. The Firebase implementation is `realtimeStore`.
// Tests use the fake in fakeDatabase.ts, so the adapter's logic runs without the SDK or an emulator.
import { endAt, get, onValue, orderByKey, push, query, ref, remove, set, startAt, type Database } from "firebase/database";

export type Unsubscribe = () => void;

export interface TrainingStore {
  /** The value at a path, as plain JSON. Null when there is nothing there. */
  read(path: string): Promise<unknown>;
  /** The children of a path whose keys (dates) fall between `from` and `to`, both inclusive. Null when none. */
  readRange(path: string, from: string, to: string): Promise<unknown>;
  subscribe(path: string, onData: (value: unknown) => void, onError: (error: Error) => void): Unsubscribe;
  subscribeRange(path: string, from: string, to: string, onData: (value: unknown) => void, onError: (error: Error) => void): Unsubscribe;
  /** Writes a value at a path. `null` removes it. */
  write(path: string, value: unknown): Promise<void>;
  /** A new child key under a path, made on the client as `push()` does. */
  newKey(path: string): string;
}

/** The store over the Firebase Realtime Database. */
export function realtimeStore(db: Database): TrainingStore {
  return {
    async read(path) {
      const snapshot = await get(ref(db, path));
      return snapshot.val();
    },
    async readRange(path, from, to) {
      const snapshot = await get(query(ref(db, path), orderByKey(), startAt(from), endAt(to)));
      return snapshot.val();
    },
    subscribe(path, onData, onError) {
      return onValue(ref(db, path), (snapshot) => onData(snapshot.val()), (error) => onError(error));
    },
    subscribeRange(path, from, to, onData, onError) {
      return onValue(
        query(ref(db, path), orderByKey(), startAt(from), endAt(to)),
        (snapshot) => onData(snapshot.val()),
        (error) => onError(error),
      );
    },
    async write(path, value) {
      if (value === null) await remove(ref(db, path));
      else await set(ref(db, path), value);
    },
    newKey(path) {
      const key = push(ref(db, path)).key;
      if (!key) throw new Error("The database could not make a new key.");
      return key;
    },
  };
}
