"use client";

import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import {
  describeSignInError,
  ensureProfileForUser,
  getFirebaseAuth,
  signInWithGoogle,
  signOutUser,
  subscribeToAuth,
  subscribeToOwner,
  type AuthUserInfo,
} from "@milesstill/firebase";
import { firebaseApp } from "../../app/firebase";
import { demoAccountFor, type DemoRole } from "../demo/accounts";
import { clearDemoMode, readDemoMode } from "../demo/mode";
import { devVisitorOverride } from "./devVisitor";

// 'loading' until the browser knows who is signed in. Pages must not decide anything before that,
// because the server render cannot know.
export type AuthStatus = "loading" | "signed-out" | "signed-in";

type AuthState = {
  status: AuthStatus;
  user: AuthUserInfo | null;
  /** True when the signed-in account is the owner (it holds the owner claim). False when signed out. */
  owner: boolean;
  /** False until the owner claim has been read for the current user (or the demo or the dev override sets it). */
  ownerReady: boolean;
  /** True when the owner status comes from the dev override, not the server. Shown in the shell so it is never mistaken for real. */
  ownerOverridden: boolean;
  /** The demo role, in development demo mode (see src/demo/mode.ts). Null otherwise, and always null in production. */
  demoRole: DemoRole | null;
  /** False until the browser has checked for demo mode. */
  demoReady: boolean;
  /** A message for the user when the last sign-in failed, or null. */
  error: string | null;
  signIn: () => Promise<void>;
  signOut: () => Promise<void>;
};

const AuthContext = createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<AuthStatus>("loading");
  const [user, setUser] = useState<AuthUserInfo | null>(null);
  const [serverOwner, setServerOwner] = useState(false);
  const [serverOwnerLoaded, setServerOwnerLoaded] = useState(false);
  const [override, setOverride] = useState<boolean | null>(null);
  const [demoRole, setDemoRole] = useState<DemoRole | null>(null);
  const [demoReady, setDemoReady] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const mode = readDemoMode();
    setDemoReady(true);
    if (mode !== "off") {
      // Demo mode never touches Firebase: the signed-in user and every domain's data are in memory.
      const account = demoAccountFor(mode);
      setDemoRole(mode);
      setUser(account.user);
      setServerOwner(true);
      setServerOwnerLoaded(true);
      setStatus("signed-in");
      return;
    }

    setOverride(devVisitorOverride() ? false : null);
    const app = firebaseApp();
    const auth = getFirebaseAuth(app);
    let stopOwner: (() => void) | null = null;
    const stopAuth = subscribeToAuth(auth, (next) => {
      stopOwner?.();
      stopOwner = null;
      setUser(next);
      setStatus(next ? "signed-in" : "signed-out");
      setServerOwner(false);
      setServerOwnerLoaded(false);
      if (next) {
        // Creates the profile on first sign-in only. A failure here must not sign the user out. A signed-in account
        // that is not the owner never gets a profile: the rules would refuse the write.
        stopOwner = subscribeToOwner(auth, (owner) => {
          setServerOwner(owner);
          setServerOwnerLoaded(true);
          if (owner) ensureProfileForUser(app, next).catch((err) => console.error("Profile not created", err));
        });
      }
    });
    return () => {
      stopAuth();
      stopOwner?.();
    };
  }, []);

  const value = useMemo<AuthState>(() => {
    const signedIn = status === "signed-in";
    return {
      status,
      user,
      owner: signedIn && (override ?? serverOwner),
      ownerReady: signedIn && (override !== null || serverOwnerLoaded),
      ownerOverridden: signedIn && demoRole === null && override !== null,
      demoRole,
      demoReady,
      error,
      signIn: async () => {
        // In demo mode the user is already signed in, so there is nothing to sign in to.
        if (demoRole !== null) return;
        setError(null);
        try {
          await signInWithGoogle(getFirebaseAuth(firebaseApp()));
        } catch (err) {
          setError(describeSignInError(err));
        }
      },
      signOut: async () => {
        if (demoRole !== null) {
          // Leaving demo mode: forget the role for this tab and go to the landing page, where the real sign-in is.
          clearDemoMode();
          window.location.assign("/");
          return;
        }
        await signOutUser(getFirebaseAuth(firebaseApp()));
      },
    };
  }, [status, user, serverOwner, serverOwnerLoaded, override, demoRole, demoReady, error]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthState {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider.");
  return ctx;
}
