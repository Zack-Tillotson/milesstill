// Small React hooks shared by the coaching views. They read through the ports, so they work with memory or Firebase.
import { useEffect, useState } from "react";

export type Loadable<T> =
  | { status: "loading" }
  | { status: "error"; message: string }
  | { status: "ready"; value: T };

/** Subscribe to a live read. `subscribe` returns the unsubscribe function. Re-subscribes when `key` changes. */
export function useLive<T>(
  subscribe: (onValue: (value: T) => void, onError: (error: Error) => void) => () => void,
  key: string,
): Loadable<T> {
  const [state, setState] = useState<Loadable<T>>({ status: "loading" });
  useEffect(() => {
    setState({ status: "loading" });
    return subscribe(
      (value) => setState({ status: "ready", value }),
      (error) => setState({ status: "error", message: error.message }),
    );
    // The subscribe function is recreated on each render; `key` decides when to subscribe again.
  }, [key]);
  return state;
}
