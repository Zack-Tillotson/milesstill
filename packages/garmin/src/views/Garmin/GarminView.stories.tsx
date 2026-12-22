// Stories for V-23. Each runs against the in-memory ports, so no network or database is involved.
// The meta type is local: packages/garmin does not depend on Storybook, and CSF objects need no import.
import type { ComponentType } from "react";
import { SessionProvider } from "@milesstill/identity";
import { GarminProvider } from "../../GarminProvider";
import { createMemoryGarminPorts, demoGarmin, DEMO_ATHLETE_ID, DEMO_NOW, type GarminMemorySeed } from "../../memory";
import type { GarminPorts } from "../../ports";
import type { GarminStatus } from "../../model/records";
import { GarminView } from "./GarminView";
import { GarminBody } from "./components/GarminBody";

const DAY = 24 * 60 * 60 * 1000;
const session = { uid: DEMO_ATHLETE_ID, roles: ["athlete"] as const };

/** Wraps a story in the session and the Garmin ports, as the app does. */
function withGarmin(ports: GarminPorts) {
  return (Story: ComponentType) => (
    <SessionProvider session={{ uid: session.uid, roles: [...session.roles] }}>
      <GarminProvider ports={ports}>
        <Story />
      </GarminProvider>
    </SessionProvider>
  );
}

function storyWith(seed: GarminMemorySeed) {
  return { decorators: [withGarmin(createMemoryGarminPorts(seed))], args: { now: DEMO_NOW } };
}

const meta = {
  title: "Garmin/Views/GarminView",
  component: GarminView,
  parameters: { layout: "padded" },
};

export default meta;

/** Connected, with a recent import and a key that has time left. The default screen. */
export const Connected = storyWith(demoGarmin);

/** Connected, but the first import has not finished yet. */
export const ConnectedNoImportYet = storyWith({
  athleteId: DEMO_ATHLETE_ID,
  status: { athleteId: DEMO_ATHLETE_ID, state: "connected", keyExpiresAt: DEMO_NOW + 95 * DAY },
});

/** Connected, with the key close to expiry. The athlete is asked to create a new one. */
export const ConnectedKeyExpiringSoon = storyWith({
  athleteId: DEMO_ATHLETE_ID,
  status: {
    athleteId: DEMO_ATHLETE_ID,
    state: "connected",
    lastImportAt: DEMO_NOW - 2 * 60 * 60 * 1000,
    keyExpiresAt: DEMO_NOW + 5 * DAY,
  },
});

/** No record. The athlete explains what Garmin is for, follows the steps, and pastes a key. */
export const NotConnected = storyWith({ athleteId: DEMO_ATHLETE_ID, status: null });

/** Not connected now, but the last failure is still listed under Failures. */
export const NotConnectedAfterFailure = storyWith({
  athleteId: DEMO_ATHLETE_ID,
  status: {
    athleteId: DEMO_ATHLETE_ID,
    state: "disconnected",
    lastFailureAt: DEMO_NOW - 3 * DAY,
    lastFailureReason: "Garmin rejected the key.",
  },
});

/** Garmin refused the key. The reason and the form are shown. */
export const NeedsReconnect = storyWith({
  athleteId: DEMO_ATHLETE_ID,
  status: {
    athleteId: DEMO_ATHLETE_ID,
    state: "needs-reconnect",
    lastImportAt: DEMO_NOW - 2 * DAY,
    lastFailureAt: DEMO_NOW - 60 * 60 * 1000,
    lastFailureReason: "Garmin rejected the key (HTTP 401). It may have expired or been deleted in Garmin Connect.",
  },
});

/** The status has not arrived yet. */
export const Loading = {
  decorators: [
    withGarmin({
      connection: createMemoryGarminPorts().connection,
      status: { subscribeStatus: () => () => undefined },
    }),
  ],
  args: { now: DEMO_NOW },
};

/** The status could not be read. The athlete can try again. */
export const LoadError = storyWith({ athleteId: DEMO_ATHLETE_ID, statusError: "permission-denied" });

/** A connect call is running. The form is disabled. Shown with the body directly, because the status is set. */
export const Connecting = {
  decorators: [withGarmin(createMemoryGarminPorts({ status: null }))],
  render: () => (
    <GarminBody status={null} now={DEMO_NOW} pending="connect" failed={null} onConnect={() => undefined} onDisconnect={() => undefined} />
  ),
};

/** Connect was refused. The message says what to check, and the form is empty again. */
export const ConnectRefused = {
  decorators: [withGarmin(createMemoryGarminPorts({ status: null }))],
  render: () => (
    <GarminBody status={null} now={DEMO_NOW} pending={null} failed="connect" onConnect={() => undefined} onDisconnect={() => undefined} />
  ),
};

/** A disconnect did not go through. Nothing has changed. */
export const DisconnectFailed = {
  decorators: [withGarmin(createMemoryGarminPorts(demoGarmin))],
  render: () => (
    <GarminBody
      status={demoGarmin.status as GarminStatus}
      now={DEMO_NOW}
      pending={null}
      failed="disconnect"
      onConnect={() => undefined}
      onDisconnect={() => undefined}
    />
  ),
};
