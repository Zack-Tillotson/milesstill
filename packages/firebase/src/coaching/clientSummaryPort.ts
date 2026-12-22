// The coach's athlete list, live from coachDashboards/{coachId} (written by a function, read here).
import type { FirebaseApp } from "firebase/app";
import { onValue, ref, type Database } from "firebase/database";
import { coachDashboardPath } from "../paths";
import { parseClientSummaries, type ClientSummaryPort } from "@milesstill/coaching";
import { toError } from "./errors";

export function createClientSummaryPort(_app: FirebaseApp, db: Database): ClientSummaryPort {
  return {
    subscribe(coachId, onChange, onError) {
      return onValue(
        ref(db, coachDashboardPath(coachId)),
        (snapshot) => onChange(parseClientSummaries(snapshot.val())),
        (error) => onError?.(toError(error)),
      );
    },
  };
}
