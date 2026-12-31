// The owner's Race Day port: reads from the database, writes through the owner's functions, and writes check-ins
// directly (OQ-10). The rules decide what the owner may read and write (database.rules.json).
import type { FirebaseApp } from "firebase/app";
import { get, onValue, push, ref, set } from "firebase/database";
import type { CheckIn, RacePort } from "@milesstill/race-day";
import { raceCheckInsPath, raceCommentsPath, racePath } from "../paths";
import { callRaceDay } from "../callables";
import type { DataDeps } from "../data";
import { checkInsFromValue, commentsFromValue, raceFromValue } from "./mapping";

export function createRacePort({ app, db }: DataDeps): RacePort {
  return {
    async get(athleteId) {
      const snapshot = await get(ref(db, racePath(athleteId)));
      return raceFromValue(snapshot.val());
    },

    save: (input) => callRaceDay(app, "saveRaceEvent", input),

    setCommenting: (commentsEnabled) => callRaceDay(app, "setCommenting", { commentsEnabled }),

    subscribeCheckIns(athleteId, onChange, onError) {
      return onValue(
        ref(db, raceCheckInsPath(athleteId)),
        (snapshot) => onChange(checkInsFromValue(snapshot.val())),
        (error) => onError?.(error),
      );
    },

    async addCheckIn(athleteId, input) {
      const reference = push(ref(db, raceCheckInsPath(athleteId)));
      if (!reference.key) throw new Error("The database did not give the check-in an id.");
      const checkIn: CheckIn = {
        id: reference.key,
        time: input.time,
        note: input.note,
        source: "manual",
        ...(input.place ? { place: input.place } : {}),
      };
      await set(reference, checkIn);
      return checkIn;
    },

    subscribeComments(athleteId, onChange, onError) {
      return onValue(
        ref(db, raceCommentsPath(athleteId)),
        (snapshot) => onChange(commentsFromValue(snapshot.val())),
        (error) => onError?.(error),
      );
    },

    hideComment: (commentId, status) => callRaceDay(app, "hideComment", { commentId, status }),
  };
}
