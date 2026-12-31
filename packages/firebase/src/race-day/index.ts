// The Race Day adapters. The owner's port needs the signed-in user (DataDeps). The public follower page needs only
// the Firebase app, because it has no user.
import type { FirebaseApp } from "firebase/app";
import type { RaceDayPorts, RaceDayPublicPorts } from "@milesstill/race-day";
import type { DataDeps } from "../data";
import { createRacePort } from "./race";
import { createRaceFollowerPort } from "./follower";

export function createRaceDayPorts(deps: DataDeps): RaceDayPorts {
  return { race: createRacePort(deps), follower: createRaceFollowerPort(deps.app) };
}

export function createRaceDayPublicPorts(app: FirebaseApp): RaceDayPublicPorts {
  return { follower: createRaceFollowerPort(app) };
}
