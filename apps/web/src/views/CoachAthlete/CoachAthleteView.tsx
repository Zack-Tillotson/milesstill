"use client";

import { useState } from "react";
import Link from "next/link";
import { Anchor, Paper, Stack, Tabs, Text, Title } from "@mantine/core";
import { ConfirmButton, EmptyState, ErrorState, LoadingState, PageHeader, icons } from "@milesstill/core";
import { GarminStatusView } from "@milesstill/garmin";
import { ConversationView } from "@milesstill/messaging";
import { useCoachingPorts } from "@milesstill/coaching";
import { useSession } from "@milesstill/identity";
import { ProgressView, RecentNotesView, RunListView, WeekPlanView, type RunLog } from "@milesstill/training";
import { InjuriesView, InjuryDetailView } from "@milesstill/wellbeing";
import { addDays, dateKeyOf } from "@milesstill/shared";
import { RunDetail } from "./components/RunDetail";
import { useRoster } from "./useRoster";

export type CoachAthleteViewProps = {
  /** The athlete, from `?a=`. Undefined when the link has none. */
  athleteId: string | undefined;
  /** The tab to open on, from `?t=`. Anything that is not a tab is ignored. */
  initialTab?: string;
  /** The coach's name, for the comments they write. */
  viewerName: string;
  /** Called after the relationship ends. The route goes back to the athlete list. */
  onEnded: () => void;
};

const BACK_LINK = "/app/coach/";
/** The tabs, by the value `?t=` uses. */
const TABS = ["week", "progress", "runs", "health", "messages", "garmin"];
/** The runs tab shows the last four weeks, today included. */
const RUN_WINDOW_DAYS = 28;

// C-01. One athlete, for their coach (PRD FR-006, FR-007, FR-018). A composition: the week, progress, runs,
// messages and Garmin status come from their domain views, and the athlete's name from the coach's roster.
export function CoachAthleteView({ athleteId, initialTab, viewerName, onEnded }: CoachAthleteViewProps) {
  const { uid: coachId } = useSession();
  const roster = useRoster(coachId);
  const ports = useCoachingPorts();
  const [tab, setTab] = useState<string | null>(TABS.includes(initialTab ?? "") ? (initialTab as string) : "week");
  const [injuryId, setInjuryId] = useState<string | null>(null);
  const [selected, setSelected] = useState<RunLog | null>(null);
  const [ending, setEnding] = useState(false);
  const [endError, setEndError] = useState<string | null>(null);
  const [today] = useState(() => dateKeyOf(new Date()));

  const backLink = (
    <Anchor component={Link} href={BACK_LINK} size="sm">Back to athletes</Anchor>
  );

  if (!athleteId) {
    return (
      <EmptyState
        icon={<icons.athlete size={40} weight="duotone" />}
        title="Choose an athlete"
        description="Open an athlete from your athlete list."
        action={backLink}
      />
    );
  }

  if (roster.status === "loading") return <LoadingState label="Loading the athlete" />;
  if (roster.status === "error") {
    return <ErrorState message="Your athletes could not be loaded. Try again in a moment." />;
  }

  const athlete = roster.athletes.find((summary) => summary.athleteId === athleteId);
  if (!athlete) {
    return (
      <EmptyState
        icon={<icons.athlete size={40} weight="duotone" />}
        title="This athlete is not on your roster"
        description="They may have left, or the link may be out of date."
        action={backLink}
      />
    );
  }

  const id: string = athleteId;
  async function endCoaching() {
    setEnding(true);
    setEndError(null);
    try {
      await ports.relationships.end(id);
      onEnded();
    } catch {
      setEndError("Coaching could not be ended. Check your connection and try again.");
      setEnding(false);
    }
  }

  return (
    <Stack gap="lg">
      <PageHeader title={athlete.displayName} description="This week, progress, runs, health, messages and Garmin status." back={backLink} />

      <Tabs value={tab} onChange={setTab} keepMounted={false}>
        <Tabs.List aria-label="Athlete sections" style={{ flexWrap: "nowrap", overflowX: "auto" }}>
          <Tabs.Tab value="week">Week</Tabs.Tab>
          <Tabs.Tab value="progress">Progress</Tabs.Tab>
          <Tabs.Tab value="runs">Runs</Tabs.Tab>
          <Tabs.Tab value="health">Health</Tabs.Tab>
          <Tabs.Tab value="messages">Messages</Tabs.Tab>
          <Tabs.Tab value="garmin">Garmin</Tabs.Tab>
        </Tabs.List>

        <Tabs.Panel value="week" pt="lg">
          <WeekPlanView athleteId={athleteId} readOnly />
        </Tabs.Panel>

        <Tabs.Panel value="progress" pt="lg">
          <ProgressView athleteId={athleteId} />
        </Tabs.Panel>

        <Tabs.Panel value="runs" pt="lg">
          <Stack gap="lg">
            <RunListView
              athleteId={athleteId}
              from={addDays(today, -(RUN_WINDOW_DAYS - 1))}
              to={today}
              onSelect={(log) => setSelected(log)}
            />
            {selected ? (
              <RunDetail athleteId={athleteId} log={selected} viewerName={viewerName} onClose={() => setSelected(null)} />
            ) : (
              <Text c="dimmed">Select a run to see its details and comments.</Text>
            )}
          </Stack>
        </Tabs.Panel>

        <Tabs.Panel value="health" pt="lg">
          {injuryId === null ? (
            <Stack gap="xl">
              <InjuriesView athleteId={athleteId} readOnly onSelect={setInjuryId} />
              <RecentNotesView athleteId={athleteId} />
            </Stack>
          ) : (
            <InjuryDetailView athleteId={athleteId} injuryId={injuryId} readOnly onBack={() => setInjuryId(null)} />
          )}
        </Tabs.Panel>

        <Tabs.Panel value="messages" pt="lg">
          <ConversationView athleteId={athleteId} viewerRole="coach" otherPartyName={athlete.displayName} />
        </Tabs.Panel>

        <Tabs.Panel value="garmin" pt="lg">
          <GarminStatusView athleteId={athleteId} />
        </Tabs.Panel>
      </Tabs>

      <Paper withBorder p="lg" radius="md">
        <Stack gap="sm" align="flex-start">
          <Title order={2} size="h4">End coaching</Title>
          <Text c="dimmed" size="sm">
            {athlete.displayName} keeps their account, plans and runs. You will no longer see their week, runs or messages.
          </Text>
          {endError ? <ErrorState message={endError} /> : null}
          <ConfirmButton
            label="End coaching"
            confirmLabel="Confirm: end coaching"
            loading={ending}
            disabled={ending}
            onConfirm={() => void endCoaching()}
          />
        </Stack>
      </Paper>
    </Stack>
  );
}
