"use client";

import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import {
  describeSignInError,
  ensureProfileForUser,
  getFirebaseAuth,
  signInWithGoogle,
  signOutUser,
  subscribeToAuth,
  type AuthUserInfo,
} from "@milestill/firebase";
import { firebaseApp } from "../../app/firebase";

// 'loading' until the browser knows who is signed in. Pages must not decide anything before that,
// because the server render cannot know.
export type AuthStatus = "loading" | "signed-out" | "signed-in";

type AuthState = {
  status: AuthStatus;
  user: AuthUserInfo | null;
  /** A message for the user when the last sign-in failed, or null. */
  error: string | null;
  signIn: () => Promise<void>;
  signOut: () => Promise<void>;
};

const AuthContext = createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<AuthStatus>("loading");
  const [user, setUser] = useState<AuthUserInfo | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const app = firebaseApp();
    const auth = getFirebaseAuth(app);
    const stop = subscribeToAuth(auth, (next) => {
      setUser(next);
      setStatus(next ? "signed-in" : "signed-out");
      if (next) {
        // Creates the profile on first sign-in only. A failure here must not sign the user out.
        ensureProfileForUser(app, next).catch((err) => console.error("Profile not created", err));
      }
    });
    return stop;
  }, []);

  const value = useMemo<AuthState>(
    () => ({
      status,
      user,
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
    }),
    [status, user, error],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthState {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider.");
  return ctx;
}
