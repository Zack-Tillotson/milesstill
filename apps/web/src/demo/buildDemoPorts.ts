// Builds the demo data and the in-memory ports for every domain. Loaded only by ./ports.ts, in demo mode.
// Every id comes from DEMO_IDS, and seeds.test.ts checks that each package's own demo data agrees with it.
import { createMemoryGarminPorts, demoGarmin, type GarminMemorySeed } from "@milesstill/garmin";
import { createMemoryIdentityPorts, demoIdentity, type IdentitySeed } from "@milesstill/identity";
import { createMemoryMediaPorts } from "@milesstill/media";
import { buildDemoMessaging, createMemoryMessagingPorts, type MessagingSeed } from "@milesstill/messaging";
import { createMemoryRaceDayPorts, demoRaceDay, raceDeactivationAt, type RaceDayPublicPorts, type RaceDaySeed } from "@milesstill/race-day";
import { createMemoryTrainingPorts, demoTrainingSeed, type DemoSeed as TrainingDemoSeed } from "@milesstill/training";
import { dateKeyOf, type DateKey } from "@milesstill/shared";
import { buildDemoWellbeing, createMemoryWellbeingPorts, type WellbeingSeed } from "@milesstill/wellbeing";
import { DEMO_IDS, demoAccountFor, type DemoRole } from "./accounts";
import type { AppPorts } from "./ports";

export type DemoSeeds = {
  identity: IdentitySeed;
  training: TrainingDemoSeed;
  messaging: MessagingSeed;
  garmin: GarminMemorySeed;
  raceDay: RaceDaySeed;
  wellbeing: Required<WellbeingSeed>;
};

/**
 * The demo race ends the demo plan: its date is the plan's last day (ADR-027), so the countdown, the plan's race day, and
 * the follower page all show the same race.
 */
function demoRaceDayFor(planEnd: DateKey | undefined): RaceDaySeed {
  const race = demoRaceDay.race;
  if (!race || !planEnd) return demoRaceDay;
  return { ...demoRaceDay, race: { ...race, date: planEnd, deactivatesAt: raceDeactivationAt(planEnd) } };
}

/** The seed data for one demo role. Pure data, no ports, so the consistency tests can read it. */
export function demoSeeds(role: DemoRole, now: Date = new Date()): DemoSeeds {
  const account = demoAccountFor(role);
  const today = dateKeyOf(now);
  const training = demoTrainingSeed(today, now.getTime());
  const messaging = buildDemoMessaging(now);

  return {
    identity: { ...demoIdentity, currentUid: account.user.uid },
    training,
    messaging: { ...messaging, currentUserId: account.user.uid },
    garmin: { ...demoGarmin, athleteId: DEMO_IDS.athlete },
    raceDay: demoRaceDayFor(training.plan?.endDate),
    wellbeing: buildDemoWellbeing(now),
  };
}

/** The ports for the signed-in app, in memory, for one demo role. */
export function buildDemoPorts(role: DemoRole, now: Date = new Date()): AppPorts {
  const seeds = demoSeeds(role, now);
  return {
    identity: createMemoryIdentityPorts(seeds.identity),
    messaging: createMemoryMessagingPorts(seeds.messaging),
    media: createMemoryMediaPorts({ uid: demoAccountFor(role).user.uid }),
    garmin: createMemoryGarminPorts(seeds.garmin),
    raceDay: createMemoryRaceDayPorts(seeds.raceDay),
    training: createMemoryTrainingPorts(seeds.training),
    wellbeing: createMemoryWellbeingPorts(seeds.wellbeing, { athleteId: DEMO_IDS.athlete }),
  };
}

/** The race follower's port for the public race page in demo mode. It shows the same race the owner sees. */
export function buildDemoRaceDayPublicPorts(): RaceDayPublicPorts {
  return { follower: createMemoryRaceDayPorts(demoSeeds("owner").raceDay).follower };
}
