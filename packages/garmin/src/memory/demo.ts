// Demo data for the app's demo mode and the stories. Fixed times, so the screens read the same every time.
import type { GarminMemorySeed } from "./memoryGarmin";
import { DEMO_ATHLETE_ID } from "./memoryGarmin";

const DAY = 24 * 60 * 60 * 1000;
/** 19 December 2026, 07:00 UTC. */
const NOW = Date.UTC(2026, 11, 19, 7, 0);

/** Alex Chen, connected, with a last import the previous morning and a key that lasts until the spring. */
export const demoGarmin: GarminMemorySeed = {
  athleteId: DEMO_ATHLETE_ID,
  status: {
    athleteId: DEMO_ATHLETE_ID,
    state: "connected",
    lastImportAt: NOW - DAY + 2 * 60 * 60 * 1000,
    keyExpiresAt: NOW + 95 * DAY,
  },
};

export const DEMO_NOW = NOW;
