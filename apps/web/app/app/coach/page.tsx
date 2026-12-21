"use client";

import { CoachAthletesView } from "@milestill/coaching";
import { useSession } from "@milestill/identity";

// The coach's athletes. Rendered inside the signed-in shell, so the session exists.
export default function Page() {
  const { uid } = useSession();
  return (
    <CoachAthletesView
      coachId={uid}
      athleteHref={(athleteId) => `/app/coach/athlete/?a=${encodeURIComponent(athleteId)}`}
      invitationsHref="/app/coach/invitations/"
    />
  );
}
