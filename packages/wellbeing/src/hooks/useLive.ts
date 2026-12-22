"use client";

import { useEffect, useRef, useState } from "react";
import type { Unsubscribe } from "../ports";

export type LiveState<T> = {
  /** The value, once it has arrived. Null while loading or after an error. */
  data: T | null;
  error: Error | null;
  /** True until the first value (or error) for the current key arrives. */
  loading: boolean;
  /** Subscribe again after an error. */
  retry: () => void;
};

type Settled<T> = { id: string; data?: T; error?: Error };

/**
 * A live value. `subscribe` gets the callbacks and returns the unsubscribe. `key` names what is subscribed to: when it
 * changes, the old subscription stops and the new one starts. A null key subscribes to nothing.
 */
export function useLive<T>(
  subscribe: (onData: (value: T) => void, onError: (error: Error) => void) => Unsubscribe,
  key: string | null,
): LiveState<T> {
  const [attempt, setAttempt] = useState(0);
  const [settled, setSettled] = useState<Settled<T> | null>(null);
  const subscribeRef = useRef(subscribe);
  useEffect(() => {
    subscribeRef.current = subscribe;
  });

  const id = key === null ? null : `${key}#${attempt}`;
  useEffect(() => {
    if (id === null) return undefined;
    return subscribeRef.current(
      (data) => setSettled({ id, data }),
      (error) => setSettled({ id, error }),
    );
  }, [id]);

  const current = settled && settled.id === id ? settled : null;
  return {
    data: current?.data ?? null,
    error: current?.error ?? null,
    loading: id !== null && current === null,
    retry: () => setAttempt((n) => n + 1),
  };
}
