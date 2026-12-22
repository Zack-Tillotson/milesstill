"use client";

import { StatusBadge } from "@milesstill/core";
import type { RaceEvent } from "../../../model/records";
import { linkStatusOf } from "../../../model/deactivation";

// Active is the success colour; off and ended are neutral. Each has a word, so status is never shown by colour alone.
export function LinkStatusBadge({ event, now }: { event: Pick<RaceEvent, "active" | "deactivatesAt">; now: number }) {
  const status = linkStatusOf(event, now);
  if (status === "active") return <StatusBadge status="success">Link on</StatusBadge>;
  if (status === "off") return <StatusBadge status="neutral">Link off</StatusBadge>;
  return <StatusBadge status="neutral">Ended</StatusBadge>;
}
