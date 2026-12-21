"use client";

import { useEffect, useState, type DependencyList } from "react";
import type { Unsubscribe } from "../ports";

export type SubscriptionState<T> = { data: T | undefined; error: boolean; loading: boolean };

/**
 * Follows a live list. Pass null to follow nothing (for example, when the signed-in user may not read it),
 * so no subscription is opened.
 */
export function useSubscription<T>(
  subscribe: ((onChange: (value: T) => void, onError: (error: unknown) => void) => Unsubscribe) | null,
  deps: DependencyList,
): SubscriptionState<T> {
  const [data, setData] = useState<T | undefined>(undefined);
  const [error, setError] = useState(false);

  useEffect(() => {
    setData(undefined);
    setError(false);
    if (!subscribe) return;
    return subscribe(
      (value) => setData(value),
      () => setError(true),
    );
    // The caller lists what the subscription depends on.
  }, deps);

  return { data, error, loading: data === undefined && !error };
}
