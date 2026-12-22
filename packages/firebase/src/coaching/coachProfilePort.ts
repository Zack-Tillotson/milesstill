// coachProfiles/{coachId}: any signed-in user reads the public fields; the coach writes their own.
import type { FirebaseApp } from "firebase/app";
import { get, ref, set, type Database } from "firebase/database";
import { coachProfilePath } from "../paths";
import { parseCoachProfile, type CoachProfilePort } from "@milesstill/coaching";

export function createCoachProfilePort(_app: FirebaseApp, db: Database): CoachProfilePort {
  return {
    async get(coachId) {
      const snapshot = await get(ref(db, coachProfilePath(coachId)));
      return parseCoachProfile(coachId, snapshot.val());
    },
    async save(profile) {
      // A profile record never holds undefined: the model leaves the photo out when it is blank.
      await set(ref(db, coachProfilePath(profile.coachId)), profile);
    },
  };
}
