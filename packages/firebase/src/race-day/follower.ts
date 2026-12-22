// The follower's port. Public: the callables take no sign-in, and the link id is the only key.
import type { FirebaseApp } from "firebase/app";
import type { RaceFollowerPort } from "@milesstill/race-day";
import { callRaceDay } from "../callables";
import { followerErrorFrom } from "./errors";

export function createRaceFollowerPort(app: FirebaseApp): RaceFollowerPort {
  return {
    async getPublic(linkId) {
      try {
        return await callRaceDay(app, "getRacePublic", { linkId });
      } catch (error) {
        throw followerErrorFrom(error);
      }
    },

    async postComment(input) {
      try {
        return await callRaceDay(app, "postRaceComment", input);
      } catch (error) {
        throw followerErrorFrom(error);
      }
    },
  };
}
