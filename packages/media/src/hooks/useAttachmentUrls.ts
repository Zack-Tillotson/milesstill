"use client";

import { useCallback, useEffect, useState } from "react";
import { MAX_URLS_PER_CALL, type AttachmentUrl } from "../contracts";
import type { Attachment } from "../model/attachment";
import { useMediaPort } from "../MediaProvider";

// Links expire, so they are kept for a while and asked for again before they stop working. The cache is per tab.
const cache = new Map<string, AttachmentUrl>();
const EXPIRY_MARGIN_MS = 60_000;

const keyOf = (athleteId: string, attachment: Attachment) => `${athleteId}|${attachment.id}`;
const fresh = (entry: AttachmentUrl | undefined): entry is AttachmentUrl => !!entry && entry.expiresAt - Date.now() > EXPIRY_MARGIN_MS;

/** Forgets every link. Tests use it; the app does not need to. */
export function clearAttachmentUrlCache(): void {
  cache.clear();
}

export type AttachmentUrls = {
  /** The link for each photo that has one, by attachment id. */
  urls: Record<string, string>;
  status: "loading" | "ready" | "error";
  retry: () => void;
};

/** Links for the photos on a record. `athleteId` is the athlete whose record it is, so the function can check the reader. */
export function useAttachmentUrls(athleteId: string, attachments: readonly Attachment[]): AttachmentUrls {
  const port = useMediaPort();
  const [version, setVersion] = useState(0);
  const [state, setState] = useState<{ status: "loading" | "ready" | "error" }>({ status: "loading" });
  const signature = attachments.map((a) => a.id).join(",");

  useEffect(() => {
    let cancelled = false;
    const missing = attachments.filter((a) => !fresh(cache.get(keyOf(athleteId, a))));
    if (missing.length === 0) {
      setState({ status: "ready" });
      return;
    }
    setState({ status: "loading" });
    const chunks: Attachment[][] = [];
    for (let i = 0; i < missing.length; i += MAX_URLS_PER_CALL) chunks.push(missing.slice(i, i + MAX_URLS_PER_CALL));
    Promise.all(chunks.map((chunk) => port.urls(athleteId, chunk).then((found) => ({ chunk, found }))))
      .then((results) => {
        for (const { chunk, found } of results) for (const a of chunk) if (found[a.id]) cache.set(keyOf(athleteId, a), found[a.id]);
        if (!cancelled) setState({ status: "ready" });
      })
      .catch(() => {
        if (!cancelled) setState({ status: "error" });
      });
    return () => {
      cancelled = true;
    };
    // The signature stands for the list, so a new array with the same photos does not ask again.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [port, athleteId, signature, version]);

  const urls: Record<string, string> = {};
  for (const a of attachments) {
    const entry = cache.get(keyOf(athleteId, a));
    if (entry) urls[a.id] = entry.url;
  }
  const retry = useCallback(() => setVersion((n) => n + 1), []);
  return { urls, status: state.status, retry };
}
