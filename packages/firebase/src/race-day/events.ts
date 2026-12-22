// The athlete's Race Day port: reads from the database, writes through the athlete's functions, and writes check-ins
// directly (OQ-10). The rules decide what the athlete may read and write (database.rules.json).
import type { FirebaseApp } from "firebase/app";
import { get, onValue, push, ref, set } from "firebase/database";
import type { CheckIn, RaceEventPort } from "@milesstill/race-day";
import { raceCheckInsPath, raceCommentsPath, raceEventPath, raceEventsPath } from "../paths";
import { callRaceDay } from "../callables";
import type { DataDeps } from "../data";
import { checkInsFromValue, commentsFromValue, eventFromValue, eventsFromValue } from "./mapping";

export function createRaceEventPort({ app, db }: DataDeps): RaceEventPort {
  return {
    subscribeEvents(athleteId, onChange, onError) {
      return onValue(
        ref(db, raceEventsPath(athleteId)),
        (snapshot) => onChange(eventsFromValue(athleteId, snapshot.val())),
        (error) => onError?.(error),
      );
    },

    async getEvent(athleteId, eventId) {
      const snapshot = await get(ref(db, raceEventPath(athleteId, eventId)));
      return eventFromValue(athleteId, eventId, snapshot.val());
    },

    save: (input) => callRaceDay(app, "saveRaceEvent", input),

    setCommenting: (eventId, commentsEnabled) => callRaceDay(app, "setCommenting", { eventId, commentsEnabled }),

    subscribeCheckIns(athleteId, eventId, onChange, onError) {
      return onValue(
        ref(db, raceCheckInsPath(athleteId, eventId)),
        (snapshot) => onChange(checkInsFromValue(snapshot.val())),
        (error) => onError?.(error),
      );
    },

    async addCheckIn(athleteId, eventId, input) {
      const reference = push(ref(db, raceCheckInsPath(athleteId, eventId)));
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

    subscribeComments(eventId, onChange, onError) {
      return onValue(
        ref(db, raceCommentsPath(eventId)),
        (snapshot) => onChange(commentsFromValue(eventId, snapshot.val())),
        (error) => onError?.(error),
      );
    },

    hideComment: (eventId, commentId, status) => callRaceDay(app, "hideComment", { eventId, commentId, status }),
  };
}
