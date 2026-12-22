"use client";

import { useEffect, useState } from "react";
import { PageHeader, ErrorState, LoadingState } from "@milesstill/core";
import { useSession } from "@milesstill/identity";
import { useGarminPorts } from "../../GarminProvider";
import type { GarminStatus } from "../../model/records";
import { GarminBody, type GarminAction } from "./components/GarminBody";

// V-23. The athlete connects, reconnects, and disconnects Garmin, and sees the status (FR-014, FR-015, FR-019).
// The view shows no import button: imports are scheduled (ADR-009). The key is held only for the connect call.
export function GarminView({ now }: { now?: number } = {}) {
  const { uid } = useSession();
  const { connection, status: statusPort } = useGarminPorts();

  // undefined: still loading. null: no record. Otherwise the record.
  const [status, setStatus] = useState<GarminStatus | null | undefined>(undefined);
  const [loadFailed, setLoadFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [pending, setPending] = useState<GarminAction | null>(null);
  const [failed, setFailed] = useState<GarminAction | null>(null);

  useEffect(() => {
    setLoadFailed(false);
    return statusPort.subscribeStatus(
      uid,
      (next) => setStatus(next),
      () => setLoadFailed(true),
    );
  }, [statusPort, uid, attempt]);

  async function connect(apiKey: string) {
    setPending("connect");
    setFailed(null);
    try {
      setStatus(await connection.connect(apiKey));
    } catch {
      // The reason is not shown: it could describe the key. The athlete sees a plain message and re-enters the key.
      setFailed("connect");
    } finally {
      setPending(null);
    }
  }

  async function disconnect() {
    setPending("disconnect");
    setFailed(null);
    try {
      setStatus(await connection.disconnect());
    } catch {
      setFailed("disconnect");
    } finally {
      setPending(null);
    }
  }

  return (
    <>
      <PageHeader
        title="Garmin"
        description="Your completed runs, imported from Garmin Connect."
      />
      {loadFailed ? (
        <ErrorState
          title="Could not load your Garmin status"
          message="Check your connection, then try again."
          onRetry={() => setAttempt((n) => n + 1)}
        />
      ) : status === undefined ? (
        <LoadingState label="Loading your Garmin status" />
      ) : (
        <GarminBody
          status={status}
          now={now ?? Date.now()}
          pending={pending}
          failed={failed}
          onConnect={connect}
          onDisconnect={disconnect}
        />
      )}
    </>
  );
}
