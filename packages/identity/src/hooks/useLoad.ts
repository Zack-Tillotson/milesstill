"use client";

import { useEffect, useState, type DependencyList } from "react";

export type LoadState<T> = {
  data: T | undefined;
  error: boolean;
  loading: boolean;
  reload: () => void;
};

/** Runs `load` when the dependencies change, and again on `reload`. Reports loading and error for the view. */
export function useLoad<T>(load: () => Promise<T>, deps: DependencyList): LoadState<T> {
  const [data, setData] = useState<T | undefined>(undefined);
  const [error, setError] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let current = true;
    setData(undefined);
    setError(false);
    load().then(
      (value) => {
        if (current) setData(value);
      },
      () => {
        if (current) setError(true);
      },
    );
    return () => {
      current = false;
    };
    // The caller lists what the load depends on. `attempt` makes reload run it again.
  }, [...deps, attempt]);

  return { data, error, loading: data === undefined && !error, reload: () => setAttempt((n) => n + 1) };
}
