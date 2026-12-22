"use client";

import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { InviteAcceptView } from "@milesstill/coaching";
import { LoadingState } from "@milesstill/core";
import { useAuth } from "../../src/auth/AuthProvider";
import { PublicCoachingProvider } from "../../src/data/PublicCoachingProvider";
import { SiteHeader } from "../../src/views/Shared/SiteHeader";

// Reads ?i= (the invitation) and the sign-in state. Waits for the sign-in state, so a signed-in visitor
// never sees the "Continue with Google" button by mistake.
function InviteRoute() {
  const invitationId = useSearchParams().get("i") ?? undefined;
  const { status, signIn } = useAuth();
  if (status === "loading") return <LoadingState />;
  return (
    <InviteAcceptView
      invitationId={invitationId}
      signedIn={status === "signed-in"}
      onSignIn={() => void signIn()}
      appHref="/app/"
    />
  );
}

export default function Page() {
  return (
    <>
      <SiteHeader />
      <PublicCoachingProvider>
        <Suspense fallback={null}>
          <InviteRoute />
        </Suspense>
      </PublicCoachingProvider>
    </>
  );
}
