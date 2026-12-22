"use client";

import { ConversationView } from "@milesstill/messaging";

// The athlete's conversation with their coach (FR-008). The view reads the signed-in user's id from the session.
export default function Page() {
  return <ConversationView viewerRole="athlete" />;
}
