// Stories for V-27, the coach's read-only card. Memory ports only.
import type { ComponentType } from "react";
import { SessionProvider } from "@milesstill/identity";
import { GarminProvider } from "../../GarminProvider";
import { createMemoryGarminPorts, DEMO_ATHLETE_ID, DEMO_NOW, type GarminMemorySeed } from "../../memory";
import type { GarminPorts } from "../../ports";
import { GarminStatusCard, GarminStatusView } from "./GarminStatusView";

const DAY = 24 * 60 * 60 * 1000;
const COACH_UID = "sam-rivera";

function withGarmin(ports: GarminPorts) {
  return (Story: ComponentType) => (
    <SessionProvider session={{ uid: COACH_UID, roles: ["coach"] }}>
      <GarminProvider ports={ports}>
        <Story />
      </GarminProvider>
    </SessionProvider>
  );
}

function storyWith(seed: GarminMemorySeed) {
  return { decorators: [withGarmin(createMemoryGarminPorts(seed))], args: { athleteId: DEMO_ATHLETE_ID } };
}

const meta = {
  title: "Garmin/Views/GarminStatusView",
  component: GarminStatusView,
  args: { athleteId: DEMO_ATHLETE_ID },
  parameters: { layout: "padded" },
};

export default meta;

/** The athlete is connected and imports are current. The coach sees it at a glance. */
export const Connected = storyWith({
  athleteId: DEMO_ATHLETE_ID,
  status: {
    athleteId: DEMO_ATHLETE_ID,
    state: "connected",
    lastImportAt: DEMO_NOW - 2 * 60 * 60 * 1000,
    keyExpiresAt: DEMO_NOW + 95 * DAY,
  },
});

/** Garmin refused the athlete's key. The coach sees the reason, but no way to act on it. */
export const NeedsReconnect = storyWith({
  athleteId: DEMO_ATHLETE_ID,
  status: {
    athleteId: DEMO_ATHLETE_ID,
    state: "needs-reconnect",
    lastImportAt: DEMO_NOW - 2 * DAY,
    lastFailureAt: DEMO_NOW - 60 * 60 * 1000,
    lastFailureReason: "Garmin rejected the key (HTTP 401).",
  },
});

/** The athlete has not connected Garmin. */
export const NotConnected = storyWith({ athleteId: DEMO_ATHLETE_ID, status: null });

/** The status has not arrived yet. */
export const Loading = {
  decorators: [
    withGarmin({
      connection: createMemoryGarminPorts().connection,
      status: { subscribeStatus: () => () => undefined },
    }),
  ],
  args: { athleteId: DEMO_ATHLETE_ID },
};

/** The status could not be read by this coach. */
export const LoadError = storyWith({ athleteId: DEMO_ATHLETE_ID, statusError: "permission-denied" });

/** The card on its own, for a list of athletes. */
export const CardOnly = {
  render: () => (
    <GarminStatusCard status={{ athleteId: DEMO_ATHLETE_ID, state: "connected", lastImportAt: DEMO_NOW - 3 * 60 * 60 * 1000 }} />
  ),
};
