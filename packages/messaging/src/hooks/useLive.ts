"use client";

import { useCallback, useEffect, useState, type DependencyList } from "react";
import type { Unsubscribe } from "../ports";

export type Loaded<T> =
  | { status: "loading" }
  | { status: "ready"; value: T }
  | { status: "error"; error: Error };

type Loading<T> = Loaded<T> & { retry: () => void };

/**
 * A live read. `subscribe` gets the callbacks and returns the unsubscribe. The state is loading until the first value,
 * then ready, and error if the subscription fails. `retry` starts the subscription again.
 */
export function useLive<T>(
  subscribe: (onValue: (value: T) => void, onError: (error: Error) => void) => Unsubscribe,
  deps: DependencyList,
): Loading<T> {
  const [state, setState] = useState<Loaded<T>>({ status: "loading" });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    setState({ status: "loading" });
    return subscribe(
      (value) => setState({ status: "ready", value }),
      (error) => setState({ status: "error", error }),
    );
    // The caller lists what the subscription depends on. `attempt` restarts it on retry.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, attempt]);

  const retry = useCallback(() => setAttempt((n) => n + 1), []);
  return { ...state, retry };
}

/** A one-off read, such as the athlete's coach. Same states as useLive. */
export function useLoad<T>(load: () => Promise<T>, deps: DependencyList): Loading<T> {
  const [state, setState] = useState<Loaded<T>>({ status: "loading" });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    setState({ status: "loading" });
    load().then(
      (value) => active && setState({ status: "ready", value }),
      (error: unknown) => active && setState({ status: "error", error: error instanceof Error ? error : new Error(String(error)) }),
    );
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, attempt]);

  const retry = useCallback(() => setAttempt((n) => n + 1), []);
  return { ...state, retry };
}
