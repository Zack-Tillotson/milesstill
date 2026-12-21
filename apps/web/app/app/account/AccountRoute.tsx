"use client";

import { AccountView } from "@milestill/identity";
import { useAuth } from "../../../src/auth/AuthProvider";

// Passes sign-out and the apply link into the account view.
export function AccountRoute() {
  const { signOut } = useAuth();
  return <AccountView onSignOut={() => void signOut()} applyHref="/app/apply/" />;
}
