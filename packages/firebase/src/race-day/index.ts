// The Race Day adapters. The athlete's ports need the signed-in user (DataDeps). The public follower page needs only
// the Firebase app, because it has no user.
import type { FirebaseApp } from "firebase/app";
import type { RaceDayPorts, RaceDayPublicPorts } from "@milesstill/race-day";
import type { DataDeps } from "../data";
import { createRaceEventPort } from "./events";
import { createRaceFollowerPort } from "./follower";

export function createRaceDayPorts(deps: DataDeps): RaceDayPorts {
  return { events: createRaceEventPort(deps), follower: createRaceFollowerPort(deps.app) };
}

export function createRaceDayPublicPorts(app: FirebaseApp): RaceDayPublicPorts {
  return { follower: createRaceFollowerPort(app) };
}
