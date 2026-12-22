"use client";

import { useState } from "react";
import { Stack } from "@mantine/core";
import { PageHeader } from "@milesstill/core";
import { DayCheckInView } from "@milesstill/training";
import { InjuriesView, InjuryDetailView } from "@milesstill/wellbeing";

// C-05. The athlete's check-in page (PRD FR-020 to FR-022): how they feel, with a note and photos for their coach, and their
// injuries, reported and updated as they change. It is a composition because the notes are the training domain's and the
// injuries are wellbeing's, and neither domain may import the other.
export function CheckInView() {
  // An injury opens in place of the list. It is not in the address, because a static page cannot name every injury.
  const [injuryId, setInjuryId] = useState<string | null>(null);

  return (
    <Stack gap="xl">
      <PageHeader title="Check-in" description="How you feel, and anything your coach should know." />
      {injuryId === null ? (
        <>
          <DayCheckInView />
          <InjuriesView onSelect={setInjuryId} />
        </>
      ) : (
        <InjuryDetailView injuryId={injuryId} onBack={() => setInjuryId(null)} />
      )}
    </Stack>
  );
}
