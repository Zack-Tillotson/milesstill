"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, type ReactNode } from "react";
import { DEFAULT_UNIT, isDistanceUnit, type DistanceUnit } from "@milesstill/core/units";
import { useOptionalIdentityPorts } from "./IdentityProvider";
import { useSubscription } from "./hooks/useSubscription";
import type { UserPreferences } from "./model/preferences";
import { useOptionalSession } from "./session";

export type Units = {
  /** The unit every distance and pace is shown in. The default until the saved setting has loaded. */
  units: DistanceUnit;
  /** False while the saved setting is still loading. A signed-out visitor is ready at once. */
  ready: boolean;
  /** Saves the choice for the signed-in user. Undefined where nobody can change it (a signed-out visitor, a story). */
  setUnits?: (units: DistanceUnit) => Promise<void>;
};

const UnitsContext = createContext<Units>({ units: DEFAULT_UNIT, ready: true });

// The last unit seen for each account is kept on this device, so the first paint of a page is already right. Without it,
// someone who chose kilometres would see miles for a moment on every full page load, until the setting arrives.
const cacheKey = (uid: string) => `milesstill.units.${uid}`;

/** The unit last seen for `uid` on this device, or null. Storage can be missing or blocked, and then there is none. */
export function readCachedUnit(storage: Pick<Storage, "getItem"> | undefined, uid: string): DistanceUnit | null {
  try {
    const value = storage?.getItem(cacheKey(uid));
    return isDistanceUnit(value) ? value : null;
  } catch {
    return null;
  }
}

export function cacheUnit(storage: Pick<Storage, "setItem"> | undefined, uid: string, unit: DistanceUnit): void {
  try {
    storage?.setItem(cacheKey(uid), unit);
  } catch {
    // A full or blocked store is not an error: the next load just waits for the setting.
  }
}

const deviceStorage = (): Storage | undefined => {
  try {
    return typeof window === "undefined" ? undefined : window.localStorage;
  } catch {
    return undefined;
  }
};

/**
 * The signed-in user's unit, read once for the whole app (D-120). Mount it inside the session and identity providers.
 * Where it is not mounted (the landing page, a race link, most stories), `useUnits` gives the default unit.
 */
export function UnitsProvider({ children }: { children: ReactNode }) {
  const session = useOptionalSession();
  const ports = useOptionalIdentityPorts();
  const uid = session?.uid ?? null;
  const preferences = useSubscription<UserPreferences | null>(
    ports && uid ? (onChange, onError) => ports.preferences.subscribe(uid, onChange, onError) : null,
    [ports, uid],
  );
  const cached = useMemo(() => (uid ? readCachedUnit(deviceStorage(), uid) : null), [uid]);
  const stored = preferences.data === undefined ? undefined : (preferences.data?.units ?? DEFAULT_UNIT);
  useEffect(() => {
    if (uid && stored !== undefined) cacheUnit(deviceStorage(), uid, stored);
  }, [uid, stored]);
  const save = ports?.preferences.save;
  const setUnits = useCallback(
    async (units: DistanceUnit) => {
      if (!save || !uid) return;
      await save(uid, { units });
    },
    [save, uid],
  );

  const value = useMemo<Units>(() => {
    const waiting = Boolean(ports && uid) && preferences.loading && cached === null;
    return {
      // While the saved setting loads, the last one seen on this device. A failed read falls back to the default:
      // a page in miles beats no page.
      units: stored ?? (preferences.loading ? cached : null) ?? DEFAULT_UNIT,
      ready: !waiting,
      setUnits: ports && uid ? setUnits : undefined,
    };
  }, [ports, uid, stored, cached, preferences.loading, setUnits]);

  return <UnitsContext.Provider value={value}>{children}</UnitsContext.Provider>;
}

/** Fixes the unit, without a database. For stories and tests that show a view in a given unit. */
export function StaticUnitsProvider({ units, children }: { units: DistanceUnit; children: ReactNode }) {
  const value = useMemo<Units>(() => ({ units, ready: true }), [units]);
  return <UnitsContext.Provider value={value}>{children}</UnitsContext.Provider>;
}

/** The unit to show distances and paces in, and a way to change it. Safe on a public page. */
export function useUnits(): Units {
  return useContext(UnitsContext);
}
