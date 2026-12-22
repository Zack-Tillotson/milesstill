"use client";

import { useCallback } from "react";
import { useRouter } from "next/navigation";
import { SignInView } from "@milesstill/identity";
import { useAuth } from "../../src/auth/AuthProvider";

// Passes the app's auth state into the sign-in view. The view itself does not read auth.
export function SignInRoute() {
  const { status, error, signIn } = useAuth();
  const router = useRouter();
  const onSignedIn = useCallback(() => {
    router.replace("/app/");
  }, [router]);
  return <SignInView status={status} error={error} onSignIn={() => void signIn()} onSignedIn={onSignedIn} />;
}
