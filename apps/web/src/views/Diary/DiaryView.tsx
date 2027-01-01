"use client";

import { useState } from "react";
import { Button, Stack } from "@mantine/core";
import { PageHeader } from "@milesstill/core";
import { DiaryDayView, DiaryView as DiaryList } from "@milesstill/training";
import type { DateKey } from "@milesstill/shared";
import { DrinksView, InjuriesView, InjuryDetailView, WeightView } from "@milesstill/wellbeing";

// The training diary (PRD FR-020 to FR-022): the days, newest first, and the editor for one day with the injuries panel under it.
// The list and the editor are training's, and the injuries are wellbeing's. Neither domain may import the other, so the page joins them.
// Under the list sit the drinks panel (FR-028) and the weight panel (FR-029), both supplementary: they are below the entries, not in the
// way of writing one.
export function DiaryView() {
  // The day open in the editor. Null shows the list.
  const [day, setDay] = useState<DateKey | null>(null);
  // An injury opened from the panel takes the place of the page's content. It is not in the address, because a static page cannot
  // name every injury.
  const [injuryId, setInjuryId] = useState<string | null>(null);

  return (
    <Stack gap="xl">
      <PageHeader title="Diary" description="Your training journal: how each day felt, what you wrote, any injuries, drinks and weight." />
      {injuryId !== null ? (
        <InjuryDetailView injuryId={injuryId} onBack={() => setInjuryId(null)} />
      ) : day === null ? (
        <Stack gap="xl">
          <DiaryList onOpenDay={setDay} />
          <DrinksView />
          <WeightView />
        </Stack>
      ) : (
        <Stack gap="md">
          <Button variant="subtle" size="xs" onClick={() => setDay(null)} style={{ alignSelf: "flex-start" }}>
            All entries
          </Button>
          <DiaryDayView initialDate={day} injuries={<InjuriesView onSelect={setInjuryId} />} />
        </Stack>
      )}
    </Stack>
  );
}
