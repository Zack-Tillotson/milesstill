"use client";

import { useMemo, type ReactNode } from "react";
import { dataDeps, type DataDeps } from "@milestill/firebase";
import { SessionProvider } from "@milestill/identity";
import { firebaseApp } from "../../app/firebase";
import { useAuth } from "../auth/AuthProvider";

// Wires each domain package to its Firebase adapter, and provides the signed-in session.
// Built once per signed-in user. Each domain adds its provider inside the session, as one line:
//   <TrainingProvider ports={createTrainingPorts(deps)}>
// The adapter lives in packages/firebase/src/<domain>/. See docs/development/feature-guide.md section 2.
export function DataProviders({ children }: { children: ReactNode }) {
  const { user, roles, rolesReady } = useAuth();
  const deps = useMemo<DataDeps | null>(() => (user ? dataDeps(firebaseApp(), user.uid) : null), [user]);

  if (!user || !deps || !rolesReady) return <>{children}</>;

  return (
    <SessionProvider session={{ uid: user.uid, roles }}>
      {children}
    </SessionProvider>
  );
}
