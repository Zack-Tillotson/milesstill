"use client";

import { useEffect, useRef, useState } from "react";
import type { RosterAthlete } from "../../../model/planList";
import type { Plan, PlanDraft } from "../../../model/records";
import type { PlanAuthoringPort } from "../../../ports";

export type PlanListData = { drafts: PlanDraft[]; assigned: { athlete: RosterAthlete; plans: Plan[] }[] };

async function loadPlanList(authoring: PlanAuthoringPort, coachId: string, athletes: readonly RosterAthlete[]): Promise<PlanListData> {
  const [drafts, assigned] = await Promise.all([
    authoring.listDrafts(coachId),
    Promise.all(athletes.map(async (athlete) => ({ athlete, plans: await authoring.listAssigned(athlete.athleteId) }))),
  ]);
  return { drafts, assigned };
}

/**
 * The coach's drafts and each athlete's assigned plans. `reload` fetches again and keeps the rows on screen while
 * it does, so an assignment does not flash the whole list away.
 */
export function usePlanList(authoring: PlanAuthoringPort, coachId: string, athletes: readonly RosterAthlete[]) {
  const [version, setVersion] = useState(0);
  const [state, setState] = useState<{ data?: PlanListData; error?: Error }>({});
  const athletesRef = useRef(athletes);
  const rosterKey = athletes.map((a) => `${a.athleteId}:${a.displayName}`).join("|");

  useEffect(() => {
    athletesRef.current = athletes;
  });

  useEffect(() => {
    let active = true;
    loadPlanList(authoring, coachId, athletesRef.current).then(
      (data) => {
        if (active) setState({ data });
      },
      (error: unknown) => {
        if (active) setState({ error: error instanceof Error ? error : new Error(String(error)) });
      },
    );
    return () => {
      active = false;
    };
  }, [authoring, coachId, rosterKey, version]);

  return {
    data: state.data ?? null,
    error: state.error ?? null,
    loading: !state.data && !state.error,
    reload: () => setVersion((n) => n + 1),
  };
}
