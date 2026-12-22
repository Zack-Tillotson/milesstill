"use client";

import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useCoachingPorts } from "@milesstill/coaching";
import { ErrorState, LoadingState } from "@milesstill/core";
import { useSession } from "@milesstill/identity";
import { CoachPlansView, PlanEditorView, type RosterAthlete } from "@milesstill/training";

const LIST_HREF = "/app/coach/plans/";

type Roster = { status: "loading" } | { status: "error" } | { status: "ready"; athletes: RosterAthlete[] };

// The coach's athletes, live, from the coaching roster. The plan views take them as a prop, so training never reads coaching.
function useRoster(coachId: string): Roster {
  const { clients } = useCoachingPorts();
  const [roster, setRoster] = useState<Roster>({ status: "loading" });
  useEffect(
    () =>
      clients.subscribe(
        coachId,
        (summaries) =>
          setRoster({
            status: "ready",
            athletes: summaries.map((summary) => ({ athleteId: summary.athleteId, displayName: summary.displayName })),
          }),
        () => setRoster({ status: "error" }),
      ),
    [clients, coachId],
  );
  return roster;
}

// `/app/coach/plans/` lists the coach's plans. `?p=new` starts a plan, and `?p=<planId>` opens a draft (FR-005).
function PlansRoute() {
  const router = useRouter();
  const { uid } = useSession();
  const planParam = useSearchParams().get("p");
  const roster = useRoster(uid);

  if (roster.status === "error") {
    return <ErrorState message="Your athletes could not be loaded. Check your connection and try again." />;
  }
  if (roster.status === "loading") return <LoadingState label="Loading your athletes" />;

  if (planParam === null) {
    return (
      <CoachPlansView
        coachId={uid}
        athletes={roster.athletes}
        editHref={(planId) => `${LIST_HREF}?p=${encodeURIComponent(planId)}`}
        newHref={`${LIST_HREF}?p=new`}
      />
    );
  }

  return (
    <PlanEditorView
      planId={planParam === "new" ? undefined : planParam}
      coachId={uid}
      athletes={roster.athletes}
      listHref={LIST_HREF}
      onSaved={(planId) => router.replace(`${LIST_HREF}?p=${encodeURIComponent(planId)}`)}
    />
  );
}

export default function Page() {
  return (
    <Suspense fallback={null}>
      <PlansRoute />
    </Suspense>
  );
}
