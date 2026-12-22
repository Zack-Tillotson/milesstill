"use client";

import { Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { RaceEventEditorView } from "@milesstill/race-day";

// The athlete's Race Day page. `?e=` picks a race, `?e=new` creates one, and no `e` shows the list (PRD FR-011).
const BASE = "/app/race-day/";

function pageHref(eventId?: string): string {
  return eventId === undefined ? BASE : `${BASE}?e=${encodeURIComponent(eventId)}`;
}

function raceUrlFor(linkId: string): string {
  return `${window.location.origin}/race/?t=${encodeURIComponent(linkId)}`;
}

function RaceDayRoute() {
  const router = useRouter();
  const eventId = useSearchParams().get("e") ?? undefined;
  return (
    <RaceEventEditorView
      eventId={eventId}
      pageHref={pageHref}
      raceUrlFor={raceUrlFor}
      onEventCreated={(id) => router.replace(pageHref(id))}
    />
  );
}

export default function Page() {
  return (
    <Suspense fallback={null}>
      <RaceDayRoute />
    </Suspense>
  );
}
