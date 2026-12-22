"use client";

import { CoachAthletesView } from "@milesstill/coaching";
import { useSession } from "@milesstill/identity";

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
