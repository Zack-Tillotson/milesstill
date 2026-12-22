"use client";

import { CoachInvitationsView } from "@milesstill/coaching";
import { useSession } from "@milesstill/identity";
import { useOrigin } from "../../../../src/data/useOrigin";

// The coach's invitations. The link is built from this site's origin.
export default function Page() {
  const { uid } = useSession();
  const origin = useOrigin();
  return <CoachInvitationsView coachId={uid} inviteUrlFor={(invitationId) => `${origin}/invite/?i=${invitationId}`} />;
}
