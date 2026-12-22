"use client";

import { createContext, useContext, type ReactNode } from "react";
import type { Role } from "./roles";

// The signed-in user, for every view under /app/. Views use `uid` for the user's own data.
// A coach's view of an athlete passes that athlete's id explicitly; the database rules decide access.
export type Session = {
  uid: string;
  roles: readonly Role[];
};

const SessionContext = createContext<Session | null>(null);

export function SessionProvider({ session, children }: { session: Session; children: ReactNode }) {
  return <SessionContext.Provider value={session}>{children}</SessionContext.Provider>;
}

export function useSession(): Session {
  const session = useContext(SessionContext);
  if (!session) throw new Error("useSession must be used inside SessionProvider.");
  return session;
}

/** The session when there is one, and null on a public page (the landing page, a race link) where nobody is signed in. */
export function useOptionalSession(): Session | null {
  return useContext(SessionContext);
}
