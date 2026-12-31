// Untyped Storybook CSF: packages/race-day has no @storybook/react-vite dependency, and adding one is not in this package's brief.
import type { ReactNode } from "react";
import { RaceDayProvider } from "../../RaceDayProvider";
import { DEMO_RACE_LINK, createMemoryRaceDayPorts, demoRace, demoRaceDay, type RaceDaySeed } from "../../memory";
import { raceDeactivationAt } from "../../model/records";
import { addDays, dateKeyOf } from "@milesstill/shared";
import { RaceFollowerView } from "./RaceFollowerView";

// A race whose day has passed, so its link has ended.
const endedDate = addDays(dateKeyOf(new Date()), -60);
const endedRace = { ...demoRace, date: endedDate, deactivatesAt: raceDeactivationAt(endedDate) };

// The follower page is public, so its stories have no session, only the follower's port.
function withFollower(seed: RaceDaySeed) {
  return (Story: () => ReactNode) => (
    <RaceDayProvider ports={createMemoryRaceDayPorts(seed)}>
      <Story />
    </RaceDayProvider>
  );
}

/** Waits for an element to appear, because the memory ports answer after a microtask. */
async function waitFor(root: HTMLElement, selector: string): Promise<HTMLElement | null> {
  for (let i = 0; i < 40; i += 1) {
    const found = root.querySelector<HTMLElement>(selector);
    if (found) return found;
    await new Promise((resolve) => setTimeout(resolve, 50));
  }
  return null;
}

/** Types into a React-controlled field and fires the event React listens for. */
function type(field: HTMLInputElement | HTMLTextAreaElement, value: string) {
  const proto = field instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
  Object.getOwnPropertyDescriptor(proto, "value")?.set?.call(field, value);
  field.dispatchEvent(new Event("input", { bubbles: true }));
}

/** A play function: fills in a name and a comment, then presses Post comment. */
async function postAComment({ canvasElement }: { canvasElement: HTMLElement }) {
  const name = await waitFor(canvasElement, 'input[autocomplete="name"]');
  const text = canvasElement.querySelector<HTMLTextAreaElement>("textarea");
  if (!(name instanceof HTMLInputElement) || !text) return;
  type(name, "Jo Park");
  type(text, "Good luck. We are all watching.");
  canvasElement.querySelector<HTMLButtonElement>('button[type="submit"]')?.click();
}

export default {
  title: "Race Day/Views/RaceFollower",
  component: RaceFollowerView,
  args: { linkId: DEMO_RACE_LINK },
};

export const Loading = {
  args: {},
  decorators: [withFollower({ ...demoRaceDay, followerReads: "pending" })],
};

export const LiveRace = {
  args: {},
  decorators: [withFollower(demoRaceDay)],
};

export const CommentsOff = {
  args: {},
  decorators: [
    withFollower({ ...demoRaceDay, race: { ...demoRace, commentsEnabled: false } }),
  ],
};

export const NotFound = {
  args: { linkId: "00000000-0000-4000-8000-000000000000" },
  decorators: [withFollower(demoRaceDay)],
};

// A race that has ended: its link is past its end, so the follower sees the same not-found page.
export const Ended = {
  args: { linkId: DEMO_RACE_LINK },
  decorators: [withFollower({ ...demoRaceDay, race: endedRace })],
};

// Posting a comment: the form is filled in and posted, and the function says the follower has posted too often.
export const RateLimited = {
  args: {},
  decorators: [withFollower({ ...demoRaceDay, followerPosts: "rate-limited" })],
  play: postAComment,
};

// Posting a comment: the request is in flight, so the button shows its loading state.
export const PostingComment = {
  args: {},
  decorators: [withFollower({ ...demoRaceDay, followerPosts: "pending" })],
  play: postAComment,
};

// A race the owner set to kilometers. Everyone sees kilometers, whatever their own setting.
export const InKilometres = {
  args: { linkId: DEMO_RACE_LINK },
  decorators: [withFollower({ ...demoRaceDay, race: { ...demoRace, units: "km" } })],
};
