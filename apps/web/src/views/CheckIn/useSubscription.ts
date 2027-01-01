"use client";

import { useEffect, useState } from "react";

export type Subscription<T> = { data: T | undefined; error: Error | undefined };

/**
 * A live read that starts again when its key changes. `subscribe` is given the callbacks and returns the stop function. The key
 * must name everything the subscription reads (the athlete, the days), so a new key is a new read.
 */
export function useSubscription<T>(subscribe: (onData: (value: T) => void, onError: (error: Error) => void) => () => void, key: string): Subscription<T> {
  const [state, setState] = useState<Subscription<T>>({ data: undefined, error: undefined });
  useEffect(() => {
    setState({ data: undefined, error: undefined });
    return subscribe(
      (data) => setState({ data, error: undefined }),
      (error) => setState({ data: undefined, error }),
    );
    // The key names what `subscribe` reads, so the read starts again only when that changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  return state;
}
