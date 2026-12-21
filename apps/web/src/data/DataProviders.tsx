"use client";

import { useMemo, type ReactNode } from "react";
import {
  createCoachingPorts,
  createGarminPorts,
  createIdentityPorts,
  createMessagingPorts,
  createRaceDayPorts,
  createTrainingPorts,
  dataDeps,
  type DataDeps,
} from "@milestill/firebase";
import { CoachingProvider } from "@milestill/coaching";
import { GarminProvider } from "@milestill/garmin";
import { IdentityProvider, SessionProvider } from "@milestill/identity";
import { MessagingProvider } from "@milestill/messaging";
import { RaceDayProvider } from "@milestill/race-day";
import { TrainingProvider } from "@milestill/training";
import { firebaseApp } from "../../app/firebase";
import { useAuth } from "../auth/AuthProvider";

// Wires each domain package to its Firebase adapter, and provides the signed-in session.
// Built once per signed-in user. Each domain adds its provider here, inside the session.
// Public pages (/invite/, /coaches/, /race/) mount their own providers in their route files.
// The adapter for a domain lives in packages/firebase/src/<domain>/.
// See docs/development/feature-guide.md section 2.
export function DataProviders({ children }: { children: ReactNode }) {
  const { user, roles, rolesReady } = useAuth();
  const deps = useMemo<DataDeps | null>(() => (user ? dataDeps(firebaseApp(), user.uid) : null), [user]);

  const ports = useMemo(() => {
    if (!deps) return null;
    return {
      identity: createIdentityPorts(deps),
      coaching: createCoachingPorts(deps),
      messaging: createMessagingPorts(deps),
      garmin: createGarminPorts(deps),
      raceDay: createRaceDayPorts(deps),
      training: createTrainingPorts(deps),
    };
  }, [deps]);

  if (!user || !deps || !ports || !rolesReady) return <>{children}</>;

  return (
    <SessionProvider session={{ uid: user.uid, roles }}>
      <IdentityProvider ports={ports.identity}>
        <CoachingProvider ports={ports.coaching}>
          <MessagingProvider ports={ports.messaging}>
            <GarminProvider ports={ports.garmin}>
              <RaceDayProvider ports={ports.raceDay}>
                <TrainingProvider ports={ports.training}>{children}</TrainingProvider>
              </RaceDayProvider>
            </GarminProvider>
          </MessagingProvider>
        </CoachingProvider>
      </IdentityProvider>
    </SessionProvider>
  );
}
