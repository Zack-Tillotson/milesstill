"use client";

import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import {
  describeSignInError,
  ensureProfileForUser,
  getFirebaseAuth,
  signInWithGoogle,
  signOutUser,
  subscribeToAuth,
  subscribeToRoles,
  type AuthUserInfo,
} from "@milestill/firebase";
import type { Role } from "@milestill/identity";
import { firebaseApp } from "../../app/firebase";
import { devRolesOverride } from "./devRoles";

// 'loading' until the browser knows who is signed in. Pages must not decide anything before that,
// because the server render cannot know.
export type AuthStatus = "loading" | "signed-out" | "signed-in";

type AuthState = {
  status: AuthStatus;
  user: AuthUserInfo | null;
  /** The roles the user holds. Empty until `rolesReady`. Always empty when signed out. */
  roles: Role[];
  /** False until the roles have been read for the current user (or a dev override is set). */
  rolesReady: boolean;
  /** True when the roles come from the dev override, not the server. Shown in the shell so it is never mistaken for real. */
  rolesOverridden: boolean;
  /** A message for the user when the last sign-in failed, or null. */
  error: string | null;
  signIn: () => Promise<void>;
  signOut: () => Promise<void>;
};

const AuthContext = createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<AuthStatus>("loading");
  const [user, setUser] = useState<AuthUserInfo | null>(null);
  const [serverRoles, setServerRoles] = useState<Role[]>([]);
  const [serverRolesLoaded, setServerRolesLoaded] = useState(false);
  const [override, setOverride] = useState<Role[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setOverride(devRolesOverride());
    const app = firebaseApp();
    const auth = getFirebaseAuth(app);
    let stopRoles: (() => void) | null = null;
    const stopAuth = subscribeToAuth(auth, (next) => {
      stopRoles?.();
      stopRoles = null;
      setUser(next);
      setStatus(next ? "signed-in" : "signed-out");
      setServerRoles([]);
      setServerRolesLoaded(false);
      if (next) {
        // Creates the profile on first sign-in only. A failure here must not sign the user out.
        ensureProfileForUser(app, next).catch((err) => console.error("Profile not created", err));
        stopRoles = subscribeToRoles(app, next.uid, (roles) => {
          setServerRoles(roles);
          setServerRolesLoaded(true);
        });
      }
    });
    return () => {
      stopAuth();
      stopRoles?.();
    };
  }, []);

  const value = useMemo<AuthState>(() => {
    const signedIn = status === "signed-in";
    return {
      status,
      user,
      roles: signedIn ? (override ?? serverRoles) : [],
      rolesReady: signedIn && (override !== null || serverRolesLoaded),
      rolesOverridden: signedIn && override !== null,
      error,
      signIn: async () => {
        setError(null);
        try {
          await signInWithGoogle(getFirebaseAuth(firebaseApp()));
        } catch (err) {
          setError(describeSignInError(err));
        }
      },
      signOut: async () => {
        await signOutUser(getFirebaseAuth(firebaseApp()));
      },
    };
  }, [status, user, serverRoles, serverRolesLoaded, override, error]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthState {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider.");
  return ctx;
}
