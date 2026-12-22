// The data a signed-in page reads in demo mode, and the public pages' ports. The demo data is loaded with a dynamic
// import, and only when demo mode is on. A production build returns null before the import, so the demo data is never
// requested there.
import type { CoachingPorts } from "@milesstill/coaching";
import type { GarminPorts } from "@milesstill/garmin";
import type { IdentityPorts } from "@milesstill/identity";
import type { MediaPort } from "@milesstill/media";
import type { MessagingPorts } from "@milesstill/messaging";
import type { RaceDayPorts, RaceDayPublicPorts } from "@milesstill/race-day";
import type { TrainingPorts } from "@milesstill/training";
import type { WellbeingPorts } from "@milesstill/wellbeing";
import type { DemoRole } from "./accounts";

/** Every domain's ports for the signed-in app. The app builds these from Firebase, or from the demo data. */
export type AppPorts = {
  identity: IdentityPorts;
  coaching: CoachingPorts;
  messaging: MessagingPorts;
  media: MediaPort;
  garmin: GarminPorts;
  raceDay: RaceDayPorts;
  training: TrainingPorts;
  wellbeing: WellbeingPorts;
};

export async function loadDemoPorts(role: DemoRole): Promise<AppPorts | null> {
  if (process.env.NODE_ENV === "production") return null;
  const { buildDemoPorts } = await import("./buildDemoPorts");
  return buildDemoPorts(role);
}

export async function loadDemoCoachingPublic(): Promise<CoachingPorts | null> {
  if (process.env.NODE_ENV === "production") return null;
  const { buildDemoCoachingPorts } = await import("./buildDemoPorts");
  return buildDemoCoachingPorts();
}

export async function loadDemoRaceDayPublic(): Promise<RaceDayPublicPorts | null> {
  if (process.env.NODE_ENV === "production") return null;
  const { buildDemoRaceDayPublicPorts } = await import("./buildDemoPorts");
  return buildDemoRaceDayPublicPorts();
}
