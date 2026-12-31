"use client";

import { RaceEditorView } from "@milesstill/race-day";

// The owner's race (PRD FR-011): its details, the follower link, check-ins, and follower comments. The owner has one race,
// so the page needs no query to choose it.
function raceUrlFor(linkId: string): string {
  return `${window.location.origin}/race/?t=${encodeURIComponent(linkId)}`;
}

export default function Page() {
  return <RaceEditorView raceUrlFor={raceUrlFor} />;
}
