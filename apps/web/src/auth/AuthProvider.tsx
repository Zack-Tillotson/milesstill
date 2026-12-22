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
  subscribeToStatus,
  type AuthUserInfo,
} from "@milesstill/firebase";
import type { Role, UserStatus } from "@milesstill/identity";
import { firebaseApp } from "../../app/firebase";
import { demoAccountFor, type DemoRole } from "../demo/accounts";
import { clearDemoMode, readDemoMode } from "../demo/mode";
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
  /**
   * The account's status (users/{uid}/status): active, suspended or pending. Null for a new account, which has no
   * status yet, and while it is not read. Null is not pending: a new account sees the normal shell.
   */
  accountStatus: UserStatus | null;
  /** False until the account status has been read for the current user (or the demo sets it). */
  accountStatusReady: boolean;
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
  const [serverRoles, setServerRoles] = useState<Role[]>([]);
  const [serverRolesLoaded, setServerRolesLoaded] = useState(false);
  const [override, setOverride] = useState<Role[] | null>(null);
  const [accountStatus, setAccountStatus] = useState<UserStatus | null>(null);
  const [accountStatusLoaded, setAccountStatusLoaded] = useState(false);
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
      setServerRoles(account.roles);
      setServerRolesLoaded(true);
      setAccountStatus("active");
      setAccountStatusLoaded(true);
      setStatus("signed-in");
      return;
    }

    setOverride(devRolesOverride());
    const app = firebaseApp();
    const auth = getFirebaseAuth(app);
    let stopRoles: (() => void) | null = null;
    let stopStatus: (() => void) | null = null;
    const stopAuth = subscribeToAuth(auth, (next) => {
      stopRoles?.();
      stopRoles = null;
      stopStatus?.();
      stopStatus = null;
      setUser(next);
      setStatus(next ? "signed-in" : "signed-out");
      setServerRoles([]);
      setServerRolesLoaded(false);
      setAccountStatus(null);
      setAccountStatusLoaded(false);
      if (next) {
        // Creates the profile on first sign-in only. A failure here must not sign the user out.
        ensureProfileForUser(app, next).catch((err) => console.error("Profile not created", err));
        stopRoles = subscribeToRoles(app, next.uid, (roles) => {
          setServerRoles(roles);
          setServerRolesLoaded(true);
        });
        stopStatus = subscribeToStatus(app, next.uid, (value) => {
          setAccountStatus(value);
          setAccountStatusLoaded(true);
        });
      }
    });
    return () => {
      stopAuth();
      stopRoles?.();
      stopStatus?.();
    };
  }, []);

  const value = useMemo<AuthState>(() => {
    const signedIn = status === "signed-in";
    return {
      status,
      user,
      roles: signedIn ? (override ?? serverRoles) : [],
      rolesReady: signedIn && (override !== null || serverRolesLoaded),
      rolesOverridden: signedIn && demoRole === null && override !== null,
      accountStatus: signedIn ? accountStatus : null,
      accountStatusReady: signedIn && accountStatusLoaded,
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
  }, [status, user, serverRoles, serverRolesLoaded, override, accountStatus, accountStatusLoaded, demoRole, demoReady, error]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthState {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider.");
  return ctx;
}
