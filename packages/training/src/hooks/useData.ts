"use client";

import { useEffect, useRef, useState } from "react";
import type { Unsubscribe } from "../ports";

export type DataState<T> = {
  /** The value, once it has arrived. Null while loading or after an error. */
  data: T | null;
  error: Error | null;
  /** True until the first value (or error) for the current key arrives. */
  loading: boolean;
  /** Ask again after an error. */
  retry: () => void;
};

type Settled<T> = { id: string; data?: T; error?: Error };

/**
 * A live value. `subscribe` is called with the callbacks and returns the unsubscribe. `key` names what is
 * subscribed to: when it changes, the old subscription stops and the new one starts. A null key subscribes to nothing.
 */
export function useLiveValue<T>(
  subscribe: (onData: (value: T) => void, onError: (error: Error) => void) => Unsubscribe,
  key: string | null,
): DataState<T> {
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

/** A value read once. A null key reads nothing. */
export function useAsyncValue<T>(load: () => Promise<T>, key: string | null): DataState<T> {
  const [attempt, setAttempt] = useState(0);
  const [settled, setSettled] = useState<Settled<T> | null>(null);
  const loadRef = useRef(load);
  useEffect(() => {
    loadRef.current = load;
  });

  const id = key === null ? null : `${key}#${attempt}`;
  useEffect(() => {
    if (id === null) return undefined;
    let active = true;
    loadRef.current().then(
      (data) => active && setSettled({ id, data }),
      (error: unknown) => active && setSettled({ id, error: error instanceof Error ? error : new Error(String(error)) }),
    );
    return () => {
      active = false;
    };
  }, [id]);

  const current = settled && settled.id === id ? settled : null;
  return {
    data: current?.data ?? null,
    error: current?.error ?? null,
    loading: id !== null && current === null,
    retry: () => setAttempt((n) => n + 1),
  };
}
