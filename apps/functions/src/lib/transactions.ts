// Transactions that start from a value the handler has already read.
//
// The Admin SDK's first attempt does not read the stored value. It runs the update with `null`, sends the result, and the
// database replies with the real value if they differ, so the update runs again with the real one. An update that returns
// `undefined` on that `null` aborts at once, and the handler then sees a missing record that is really there. So the first
// attempt starts from the value the handler read, and every later attempt sees the database's own value.
import type { RefLike, TransactionResultLike } from "./deps";

export async function transactFrom<T>(
  ref: RefLike,
  known: T | null,
  update: (current: T | null) => T | null | undefined,
): Promise<TransactionResultLike> {
  let attempt = 0;
  return ref.transaction((current) => {
    const value = attempt === 0 && (current === null || current === undefined) ? known : (current as T | null);
    attempt += 1;
    return update(value);
  });
}
