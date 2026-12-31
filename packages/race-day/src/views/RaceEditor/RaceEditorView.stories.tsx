// Untyped Storybook CSF: packages/race-day has no @storybook/react-vite dependency, and adding one is not in this package's brief.
import type { ReactNode } from "react";
import type { Session } from "@milesstill/identity";
import { SessionProvider } from "@milesstill/identity";
import { RaceDayProvider } from "../../RaceDayProvider";
import { DEMO_ATHLETE_ID, createMemoryRaceDayPorts, demoRaceDay, type RaceDaySeed } from "../../memory";
import { demoRace } from "../../memory/demo";
import { RaceEditorView } from "./RaceEditorView";

const athlete: Session = { uid: DEMO_ATHLETE_ID };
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

// Comments turned off, and some of them hidden.
const moderation: RaceDaySeed = {
  ...demoRaceDay,
  race: { ...demoRace, commentsEnabled: false },
  comments: (demoRaceDay.comments ?? []).map((c, i) => ({ ...c, status: i % 2 === 1 ? "hidden" : "visible" })),
};

export default {
  title: "Race Day/Views/RaceEditor",
  component: RaceEditorView,
  args: { raceUrlFor },
};

// No race yet: the form to create one.
export const NoRaceYet = {
  args: {},
  decorators: [withRaceDay({ athleteId: DEMO_ATHLETE_ID, race: null, checkIns: [], comments: [] })],
};

// The saved race, with its link, check-ins and comments.
export const SavedWithLink = {
  args: {},
  decorators: [withRaceDay(demoRaceDay)],
};

export const ModerationWithHiddenComments = {
  args: {},
  decorators: [withRaceDay(moderation)],
};

export const Loading = {
  args: {},
  decorators: [withRaceDay({ ...demoRaceDay, athleteReads: "pending" })],
};

export const LoadFailed = {
  args: {},
  decorators: [withRaceDay({ ...demoRaceDay, athleteReads: "error" })],
};
