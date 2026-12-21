"use client";

import { CoachProfileEditorView } from "@milestill/coaching";
import { useSession } from "@milestill/identity";
import { useOrigin } from "../../../../src/data/useOrigin";

// The coach's own profile editor. The public link is built from this site's origin.
export default function Page() {
  const { uid } = useSession();
  const origin = useOrigin();
  return <CoachProfileEditorView coachId={uid} profileUrlFor={(coachId) => `${origin}/coaches/?c=${coachId}`} />;
}
