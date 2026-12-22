// Builds the demo data and the in-memory ports for every domain. Loaded only by ./ports.ts, in demo mode.
// Every id comes from DEMO_IDS, and seeds.test.ts checks that each package's own demo data agrees with it.
import { createMemoryCoachingPorts, demoCoaching, type CoachingPorts, type CoachingSeed } from "@milesstill/coaching";
import { createMemoryGarminPorts, demoGarmin, type GarminMemorySeed } from "@milesstill/garmin";
import { createMemoryIdentityPorts, demoIdentity, type IdentitySeed } from "@milesstill/identity";
import { createMemoryMediaPorts } from "@milesstill/media";
import {
  buildDemoMessaging,
  createMemoryMessagingPorts,
  type AppNotification,
  type DemoLog,
  type MessagingSeed,
} from "@milesstill/messaging";
import { createMemoryRaceDayPorts, demoRaceDay, type RaceDayPublicPorts, type RaceDaySeed } from "@milesstill/race-day";
import { createMemoryTrainingPorts, demoTrainingSeed, type DemoSeed as TrainingDemoSeed } from "@milesstill/training";
import { dateKeyOf } from "@milesstill/shared";
import { buildDemoWellbeing, createMemoryWellbeingPorts, type WellbeingSeed } from "@milesstill/wellbeing";
import { DEMO_IDS, demoAccountFor, type DemoRole } from "./accounts";
import type { AppPorts } from "./ports";

export type DemoSeeds = {
  identity: IdentitySeed;
  coaching: CoachingSeed;
  training: TrainingDemoSeed;
  messaging: MessagingSeed;
  garmin: GarminMemorySeed;
  raceDay: RaceDaySeed;
  wellbeing: Required<WellbeingSeed>;
};

const HOUR = 60 * 60 * 1000;

/** Sam's own notifications, for the coach's bell. Alex's are in the messaging demo. */
function coachNotifications(now: number): AppNotification[] {
  return [
    {
      id: "coach-n01",
      kind: "message",
      title: "Alex Chen sent you a message",
      body: "Seen it. Thanks, I will keep the pace down on the first hill.",
      link: `/app/coach/athlete/?a=${DEMO_IDS.athlete}`,
      createdAt: now - 2 * HOUR,
    },
    {
      id: "coach-n02",
      kind: "import",
      title: "Alex Chen logged a run from Garmin",
      body: "The run is ready to look at.",
      link: `/app/coach/athlete/?a=${DEMO_IDS.athlete}`,
      createdAt: now - 3 * HOUR,
    },
  ];
}

/**
 * The seed data for one demo role. Pure data, no ports, so the consistency tests can read it.
 * The comments and the comment link sit on the athlete's latest run, so they point at a run that exists.
 */
export function demoSeeds(role: DemoRole, now: Date = new Date()): DemoSeeds {
  const account = demoAccountFor(role);
  const today = dateKeyOf(now);
  const training = demoTrainingSeed(today, now.getTime());

  const latest = training.logs.filter((log) => log.date < today).reduce<(typeof training.logs)[number] | null>(
    (best, log) => (best === null || log.date > best.date ? log : best),
    null,
  );
  const log: DemoLog | undefined = latest ? { id: latest.id, date: latest.date } : undefined;
  const messaging = buildDemoMessaging(now, log);

  // Sam's roles follow the demo: the admin role appears only in the admin demo.
  const samRoles = demoAccountFor(role === "admin" ? "admin" : "coach").roles;

  return {
    identity: {
      ...demoIdentity,
      currentUid: account.user.uid,
      users: demoIdentity.users.map((user) => (user.uid === DEMO_IDS.coach ? { ...user, roles: samRoles } : user)),
    },
    coaching: demoCoaching,
    training,
    messaging: {
      ...messaging,
      currentUserId: account.user.uid,
      // Jo has a coach, and no messages yet.
      coaches: { ...messaging.coaches, [DEMO_IDS.secondAthlete]: DEMO_IDS.coach },
      conversations: { ...messaging.conversations, [DEMO_IDS.secondAthlete]: [] },
      notifications: { ...messaging.notifications, [DEMO_IDS.coach]: coachNotifications(now.getTime()) },
    },
    garmin: { ...demoGarmin, athleteId: DEMO_IDS.athlete },
    raceDay: demoRaceDay,
    wellbeing: buildDemoWellbeing(now),
  };
}

/** The ports for the signed-in app, in memory, for one demo role. */
export function buildDemoPorts(role: DemoRole, now: Date = new Date()): AppPorts {
  const seeds = demoSeeds(role, now);
  return {
    identity: createMemoryIdentityPorts(seeds.identity),
    coaching: createMemoryCoachingPorts(seeds.coaching),
    messaging: createMemoryMessagingPorts(seeds.messaging),
    media: createMemoryMediaPorts({ uid: demoAccountFor(role).user.uid }),
    garmin: createMemoryGarminPorts(seeds.garmin),
    raceDay: createMemoryRaceDayPorts(seeds.raceDay),
    training: createMemoryTrainingPorts(seeds.training),
    wellbeing: createMemoryWellbeingPorts(seeds.wellbeing, { athleteId: DEMO_IDS.athlete }),
  };
}

/** The coaching ports for the public pages (invitation preview, coach profile) in demo mode. */
export function buildDemoCoachingPorts(): CoachingPorts {
  return createMemoryCoachingPorts(demoCoaching);
}

/** The race follower's port for the public race page in demo mode. */
export function buildDemoRaceDayPublicPorts(): RaceDayPublicPorts {
  return { follower: createMemoryRaceDayPorts(demoRaceDay).follower };
}
