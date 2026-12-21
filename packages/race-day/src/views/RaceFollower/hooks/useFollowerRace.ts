"use client";

import { useCallback, useEffect, useState } from "react";
import type { PublicRace } from "../../../model/records";
import { FOLLOWER_REFRESH_MS } from "../../../model/followerForm";
import { RaceFollowerError } from "../../../model/errors";
import { useRaceFollowerPort } from "../../../RaceDayProvider";

export type FollowerPage =
  | { status: "loading" }
  | { status: "ready"; race: PublicRace }
  | { status: "gone" }
  | { status: "error" };

/**
 * The shared race for one link. Reloads every FOLLOWER_REFRESH_MS while the tab is visible, and pauses while it is
 * hidden. A failed reload keeps what is on screen. A not-found reply means the page is gone.
 */
export function useFollowerRace(linkId: string): {
  page: FollowerPage;
  refresh: () => Promise<void>;
  markGone: () => void;
} {
  const follower = useRaceFollowerPort();
  const [page, setPage] = useState<FollowerPage>({ status: "loading" });

  const load = useCallback(async () => {
    if (linkId.trim() === "") {
      setPage({ status: "gone" });
      return;
    }
    try {
      const race = await follower.getPublic(linkId);
      setPage({ status: "ready", race });
    } catch (error) {
      if (error instanceof RaceFollowerError && error.code === "not-found") {
        setPage({ status: "gone" });
        return;
      }
      setPage((current) => (current.status === "ready" ? current : { status: "error" }));
    }
  }, [follower, linkId]);

  useEffect(() => {
    let timer: ReturnType<typeof setInterval> | undefined;
    const stop = () => {
      if (timer !== undefined) {
        clearInterval(timer);
        timer = undefined;
      }
    };
    const start = () => {
      if (timer === undefined) timer = setInterval(() => void load(), FOLLOWER_REFRESH_MS);
    };
    const onVisibilityChange = () => {
      if (document.visibilityState === "visible") {
        void load();
        start();
      } else {
        stop();
      }
    };

    void load();
    if (document.visibilityState === "visible") start();
    document.addEventListener("visibilitychange", onVisibilityChange);
    return () => {
      stop();
      document.removeEventListener("visibilitychange", onVisibilityChange);
    };
  }, [load]);

  const markGone = useCallback(() => setPage({ status: "gone" }), []);
  return { page, refresh: load, markGone };
}
