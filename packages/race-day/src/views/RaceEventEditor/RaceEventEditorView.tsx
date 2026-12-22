"use client";

import { useEffect, useState } from "react";
import { useSession } from "@milesstill/identity";
import { NEW_RACE_EVENT } from "../../model/eventForm";
import { EventEditor } from "./components/EventEditor";
import { EventList } from "./components/EventList";

export type RaceEventEditorViewProps = {
  /** Undefined shows the list. `NEW_RACE_EVENT` creates a race. Any other value edits that race. */
  eventId?: string;
  /** The link to this page for a list (no argument), a new race (`NEW_RACE_EVENT`), or one race (its id). */
  pageHref: (eventId?: string) => string;
  /** The full follower link for a link id (PRD FR-011). The route supplies the site's address. */
  raceUrlFor: (linkId: string) => string;
  /** Called after a new race is saved, so the page can change its address to that race. */
  onEventCreated?: (eventId: string) => void;
};

// The athlete's Race Day page (PRD FR-011, athlete only). The list, or the editor for one race.
export function RaceEventEditorView({ eventId, pageHref, raceUrlFor, onEventCreated }: RaceEventEditorViewProps) {
  const { uid } = useSession();
  const [createdId, setCreatedId] = useState<string | undefined>(undefined);

  // A new address from the page (for example, after the user picks another race) drops any id from an earlier save.
  useEffect(() => {
    setCreatedId(undefined);
  }, [eventId]);

  const current = createdId ?? eventId;
  if (current === undefined) return <EventList athleteId={uid} pageHref={pageHref} />;

  return (
    <EventEditor
      key={current}
      athleteId={uid}
      eventId={current === NEW_RACE_EVENT ? undefined : current}
      pageHref={pageHref}
      raceUrlFor={raceUrlFor}
      onCreated={(id) => {
        setCreatedId(id);
        onEventCreated?.(id);
      }}
    />
  );
}
