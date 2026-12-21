"use client";

import { useEffect, useState } from "react";

type Subscribe<T> = (onValue: (value: T) => void, onError: (error: Error) => void) => () => void;

/**
 * A live read from a port. `value` is undefined while it loads. `key` names what is read, so the read starts again
 * when the athlete or the event changes. `retry` starts it again after an error.
 */
export function useLive<T>(subscribe: Subscribe<T>, key: string): { value: T | undefined; error: Error | null; retry: () => void } {
  const [state, setState] = useState<{ value?: T; error: Error | null }>({ error: null });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    setState({ error: null });
    return subscribe(
      (value) => setState({ value, error: null }),
      (error) => setState({ error }),
    );
    // The subscription is rebuilt when its key or a retry changes. The closure it captures reads the same ids.
  }, [key, attempt]);

  return { value: state.value, error: state.error, retry: () => setAttempt((n) => n + 1) };
}
