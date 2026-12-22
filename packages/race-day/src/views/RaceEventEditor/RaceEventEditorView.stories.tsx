// Untyped Storybook CSF: packages/race-day has no @storybook/react-vite dependency, and adding one is not in this package's brief.
import type { ReactNode } from "react";
import type { Session } from "@milesstill/identity";
import { SessionProvider } from "@milesstill/identity";
import { RaceDayProvider } from "../../RaceDayProvider";
import { DEMO_ATHLETE_ID, DEMO_ENDED_ID, DEMO_MARATHON_ID, createMemoryRaceDayPorts, demoRaceDay, type RaceDaySeed } from "../../memory";
import { NEW_RACE_EVENT } from "../../model/eventForm";
import { RaceEventEditorView } from "./RaceEventEditorView";

const athlete: Session = { uid: DEMO_ATHLETE_ID, roles: ["athlete"] };
const pageHref = (eventId?: string) => (eventId === undefined ? "/app/race-day/" : `/app/race-day/?e=${eventId}`);
const raceUrlFor = (linkId: string) => `https://milesstill.example/race/?t=${linkId}`;

function withRaceDay(seed: RaceDaySeed) {
  return (Story: () => ReactNode) => (
    <SessionProvider session={athlete}>
      <RaceDayProvider ports={createMemoryRaceDayPorts(seed)}>
        <Story />
      </RaceDayProvider>
    </SessionProvider>
  );
}

const moderation: RaceDaySeed = {
  ...demoRaceDay,
  events: (demoRaceDay.events ?? []).map((e) => (e.id === DEMO_MARATHON_ID ? { ...e, commentsEnabled: false } : e)),
  comments: {
    ...demoRaceDay.comments,
    [DEMO_MARATHON_ID]: (demoRaceDay.comments?.[DEMO_MARATHON_ID] ?? []).map((c, i) => ({
      ...c,
      status: i % 2 === 1 ? "hidden" : "visible",
    })),
  },
};

export default {
  title: "Race Day/Views/RaceEventEditor",
  component: RaceEventEditorView,
  args: { pageHref, raceUrlFor },
};

// The list: no races yet, races, loading, and a failed read.
export const ListEmpty = {
  args: {},
  decorators: [withRaceDay({ athleteId: DEMO_ATHLETE_ID, events: [] })],
};

export const ListWithEvents = {
  args: {},
  decorators: [withRaceDay(demoRaceDay)],
};

export const ListLoading = {
  args: {},
  decorators: [withRaceDay({ ...demoRaceDay, athleteReads: "pending" })],
};

export const ListError = {
  args: {},
  decorators: [withRaceDay({ ...demoRaceDay, athleteReads: "error" })],
};

// The editor: a new race, a saved race with its link, and a race that has ended.
export const EditorNew = {
  args: { eventId: NEW_RACE_EVENT },
  decorators: [withRaceDay(demoRaceDay)],
};

export const EditorSavedWithLink = {
  args: { eventId: DEMO_MARATHON_ID },
  decorators: [withRaceDay(demoRaceDay)],
};

export const EndedEvent = {
  args: { eventId: DEMO_ENDED_ID },
  decorators: [withRaceDay(demoRaceDay)],
};

// Comments turned off, and some of them hidden.
export const ModerationWithHiddenComments = {
  args: { eventId: DEMO_MARATHON_ID },
  decorators: [withRaceDay(moderation)],
};
