// Typed calls to the Cloud Functions in each domain's contract. The contract (in the domain package)
// names every callable, its input, and its output. These wrappers only add the types.
import type { FirebaseApp } from "firebase/app";
import type { CallableContract } from "@milesstill/shared";
import type { CoachingCallables } from "@milesstill/coaching";
import type { GarminCallables } from "@milesstill/garmin";
import type { RaceDayCallables } from "@milesstill/race-day";
import type { TrainingCallables } from "@milesstill/training";
import type { IdentityCallables } from "@milesstill/identity";
import type { MediaCallables } from "@milesstill/media/contracts";
import { callFunction } from "./data";

/** Call one named callable from a contract, with its input and output types. */
export function callContract<C extends CallableContract, N extends keyof C & string>(
  app: FirebaseApp,
  name: N,
  input: C[N]["input"],
): Promise<C[N]["output"]> {
  return callFunction<C[N]["input"], C[N]["output"]>(app, name, input);
}

export function callIdentity<N extends keyof IdentityCallables & string>(
  app: FirebaseApp,
  name: N,
  input: IdentityCallables[N]["input"],
): Promise<IdentityCallables[N]["output"]> {
  return callContract<IdentityCallables, N>(app, name, input);
}

export function callCoaching<N extends keyof CoachingCallables & string>(
  app: FirebaseApp,
  name: N,
  input: CoachingCallables[N]["input"],
): Promise<CoachingCallables[N]["output"]> {
  return callContract<CoachingCallables, N>(app, name, input);
}

export function callTraining<N extends keyof TrainingCallables & string>(
  app: FirebaseApp,
  name: N,
  input: TrainingCallables[N]["input"],
): Promise<TrainingCallables[N]["output"]> {
  return callContract<TrainingCallables, N>(app, name, input);
}

export function callGarmin<N extends keyof GarminCallables & string>(
  app: FirebaseApp,
  name: N,
  input: GarminCallables[N]["input"],
): Promise<GarminCallables[N]["output"]> {
  return callContract<GarminCallables, N>(app, name, input);
}

export function callRaceDay<N extends keyof RaceDayCallables & string>(
  app: FirebaseApp,
  name: N,
  input: RaceDayCallables[N]["input"],
): Promise<RaceDayCallables[N]["output"]> {
  return callContract<RaceDayCallables, N>(app, name, input);
}

export function callMedia<N extends keyof MediaCallables & string>(
  app: FirebaseApp,
  name: N,
  input: MediaCallables[N]["input"],
): Promise<MediaCallables[N]["output"]> {
  return callContract<MediaCallables, N>(app, name, input);
}
