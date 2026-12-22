"use client";

import { useEffect, useMemo, useState, type ReactNode } from "react";
import {
  createCoachingPorts,
  createGarminPorts,
  createIdentityPorts,
  createMediaPorts,
  createMessagingPorts,
  createRaceDayPorts,
  createTrainingPorts,
  createWellbeingPorts,
  dataDeps,
  type DataDeps,
} from "@milesstill/firebase";
import { CoachingProvider } from "@milesstill/coaching";
import { LoadingState } from "@milesstill/core";
import { GarminProvider } from "@milesstill/garmin";
import { IdentityProvider, SessionProvider, UnitsProvider } from "@milesstill/identity";
import { MediaProvider } from "@milesstill/media";
import { MessagingProvider } from "@milesstill/messaging";
import { RaceDayProvider } from "@milesstill/race-day";
import { TrainingProvider } from "@milesstill/training";
import { WellbeingProvider } from "@milesstill/wellbeing";
import { firebaseApp } from "../../app/firebase";
import { useAuth } from "../auth/AuthProvider";
import type { DemoRole } from "../demo/accounts";
import { loadDemoPorts, type AppPorts } from "../demo/ports";

// Wires each domain package to its adapter, and provides the signed-in session. Built once per signed-in user.
// In demo mode the adapters are the in-memory ports of the demo data (src/demo), and Firebase is not touched.
// Public pages (/invite/, /coaches/, /race/) mount their own ports (see PublicCoachingProvider, PublicRaceDayProvider).
// The adapter for a domain lives in packages/firebase/src/<domain>/. See docs/development/feature-guide.md section 2.
function firebasePorts(deps: DataDeps): AppPorts {
  return {
    identity: createIdentityPorts(deps),
    coaching: createCoachingPorts(deps),
    messaging: createMessagingPorts(deps),
    media: createMediaPorts(deps),
    garmin: createGarminPorts(deps),
    raceDay: createRaceDayPorts(deps),
    training: createTrainingPorts(deps),
    wellbeing: createWellbeingPorts(deps),
  };
}

/** The demo ports for a role, loaded once per role. Null until they are ready. */
function useDemoPorts(role: DemoRole | null): AppPorts | null {
  const [loaded, setLoaded] = useState<{ role: DemoRole; ports: AppPorts } | null>(null);
  useEffect(() => {
    if (role === null) return;
    let cancelled = false;
    void loadDemoPorts(role).then((ports) => {
      if (!cancelled && ports) setLoaded({ role, ports });
    });
    return () => {
      cancelled = true;
    };
  }, [role]);
  return role !== null && loaded?.role === role ? loaded.ports : null;
}

export function DataProviders({ children }: { children: ReactNode }) {
  const { user, roles, rolesReady, demoRole } = useAuth();
  const deps = useMemo<DataDeps | null>(
    () => (user && demoRole === null ? dataDeps(firebaseApp(), user.uid) : null),
    [user, demoRole],
  );
  const firebase = useMemo(() => (deps ? firebasePorts(deps) : null), [deps]);
  const demo = useDemoPorts(demoRole);
  const ports = demoRole !== null ? demo : firebase;

  if (!user) return <>{children}</>;
  if (!ports) return demoRole !== null ? <LoadingState /> : <>{children}</>;
  if (!rolesReady) return <>{children}</>;

  return (
    <SessionProvider session={{ uid: user.uid, roles }}>
      <IdentityProvider ports={ports.identity}>
        <UnitsProvider>
          <CoachingProvider ports={ports.coaching}>
            <MediaProvider port={ports.media}>
              <MessagingProvider ports={ports.messaging}>
                <GarminProvider ports={ports.garmin}>
                  <RaceDayProvider ports={ports.raceDay}>
                    <TrainingProvider ports={ports.training}>
                      <WellbeingProvider ports={ports.wellbeing}>{children}</WellbeingProvider>
                    </TrainingProvider>
                  </RaceDayProvider>
                </GarminProvider>
              </MessagingProvider>
            </MediaProvider>
          </CoachingProvider>
        </UnitsProvider>
      </IdentityProvider>
    </SessionProvider>
  );
}
