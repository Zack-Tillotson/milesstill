import { describe, expect, it } from "vitest";
import {
  applicationPath,
  athleteCoachPath,
  clientSummaryPath,
  conversationMessagesPath,
  conversationMetaPath,
  coachDashboardPath,
  coachProfilePath,
  garminStatusPath,
  invitationPath,
  logCommentPath,
  logCommentsPath,
  logPath,
  injuriesPath,
  injuryPath,
  injuryUpdatePath,
  injuryUpdatesPath,
  reflectionPath,
  reflectionsPath,
  logsDayPath,
  messagePath,
  notificationPath,
  notificationsPath,
  planDraftPath,
  planDraftsPath,
  planPath,
  plansPath,
  privateGarminPath,
  raceCheckInPath,
  raceCheckInsPath,
  raceCommentPath,
  raceCommentsPath,
  raceEventPath,
  raceEventsPath,
  raceLinkPath,
  relationshipPath,
  relationshipsOfCoachPath,
  userStatusPath,
  workoutPath,
  workoutsDayPath,
  workoutsPath,
} from "./paths";

const ids = {
  uid: "uid1",
  coach: "coach1",
  athlete: "ath1",
  plan: "plan1",
  log: "log1",
  comment: "c1",
  uuid: "6f1c2a3e-1111-4444-8888-aaaaaaaaaaaa",
};

describe("paths", () => {
  it("builds the user, coaching, and application paths", () => {
    expect(userStatusPath(ids.uid)).toBe("users/uid1/status");
    expect(applicationPath(ids.uid)).toBe("applications/uid1");
    expect(coachProfilePath(ids.coach)).toBe("coachProfiles/coach1");
    expect(invitationPath(ids.uuid)).toBe(`invitations/${ids.uuid}`);
    expect(relationshipsOfCoachPath(ids.coach)).toBe("relationships/coach1");
    expect(relationshipPath(ids.coach, ids.athlete)).toBe("relationships/coach1/ath1");
    expect(athleteCoachPath(ids.athlete)).toBe("athleteCoach/ath1");
    expect(coachDashboardPath(ids.coach)).toBe("coachDashboards/coach1");
    expect(clientSummaryPath(ids.coach, ids.athlete)).toBe("coachDashboards/coach1/ath1");
  });

  it("builds the plan, draft, and workout paths", () => {
    expect(plansPath(ids.athlete)).toBe("plans/ath1");
    expect(planPath(ids.athlete, ids.plan)).toBe("plans/ath1/plan1");
    expect(planDraftsPath(ids.coach)).toBe("planDrafts/coach1");
    expect(planDraftPath(ids.coach, ids.plan)).toBe("planDrafts/coach1/plan1");
    expect(workoutsPath(ids.athlete)).toBe("workouts/ath1");
    expect(workoutsDayPath(ids.athlete, "2027-01-04")).toBe("workouts/ath1/2027-01-04");
    expect(workoutPath(ids.athlete, "2027-01-04", "w9")).toBe("workouts/ath1/2027-01-04/w9");
  });

  it("builds the log, messaging, and notification paths", () => {
    expect(logsDayPath(ids.athlete, "2027-01-04")).toBe("logs/ath1/2027-01-04");
    expect(logPath(ids.athlete, "2027-01-04", ids.log)).toBe("logs/ath1/2027-01-04/log1");
    expect(reflectionsPath(ids.athlete)).toBe("reflections/ath1");
    expect(reflectionPath(ids.athlete, "2027-01-04")).toBe("reflections/ath1/2027-01-04");
    expect(injuriesPath(ids.athlete)).toBe("injuries/ath1");
    expect(injuryPath(ids.athlete, "i1")).toBe("injuries/ath1/i1");
    expect(injuryUpdatesPath(ids.athlete, "i1")).toBe("injuryUpdates/ath1/i1");
    expect(injuryUpdatePath(ids.athlete, "i1", "u1")).toBe("injuryUpdates/ath1/i1/u1");
    expect(conversationMetaPath(ids.athlete)).toBe("conversations/ath1/meta");
    expect(conversationMessagesPath(ids.athlete)).toBe("conversations/ath1/messages");
    expect(messagePath(ids.athlete, "m1")).toBe("conversations/ath1/messages/m1");
    expect(logCommentsPath(ids.athlete, ids.log)).toBe("comments/ath1/log1");
    expect(logCommentPath(ids.athlete, ids.log, ids.comment)).toBe("comments/ath1/log1/c1");
    expect(notificationsPath(ids.uid)).toBe("notifications/uid1");
    expect(notificationPath(ids.uid, "n1")).toBe("notifications/uid1/n1");
  });

  it("builds the Garmin paths, including the functions-only key", () => {
    expect(garminStatusPath(ids.athlete)).toBe("garminStatus/ath1");
    expect(privateGarminPath(ids.athlete)).toBe("private/garmin/ath1");
  });

  it("builds the Race Day paths, with check-ins under the event", () => {
    expect(raceEventsPath(ids.athlete)).toBe("raceEvents/ath1");
    expect(raceEventPath(ids.athlete, "e1")).toBe("raceEvents/ath1/e1");
    expect(raceCheckInsPath(ids.athlete, "e1")).toBe("raceEvents/ath1/e1/checkIns");
    expect(raceCheckInPath(ids.athlete, "e1", "k1")).toBe("raceEvents/ath1/e1/checkIns/k1");
    expect(raceLinkPath(ids.uuid)).toBe(`raceLinks/${ids.uuid}`);
    expect(raceCommentsPath("e1")).toBe("raceComments/e1");
    expect(raceCommentPath("e1", "c1")).toBe("raceComments/e1/c1");
  });
});

describe("path safety", () => {
  it("refuses an empty id", () => {
    expect(() => planPath("", "plan1")).toThrow(/athleteId/);
  });

  it("refuses ids that would change the path", () => {
    expect(() => planPath("ath/1", "plan1")).toThrow(/athleteId/);
    expect(() => planPath("ath1", "plan.1")).toThrow(/planId/);
    expect(() => planPath("ath1", "$plan")).toThrow(/planId/);
    expect(() => planPath("ath1", "[x]")).toThrow(/planId/);
    expect(() => planPath("ath1", "a#b")).toThrow(/planId/);
  });

  it("refuses a date that is not a calendar day", () => {
    expect(() => workoutsDayPath("ath1", "2027-02-30")).toThrow(/date/);
    expect(() => logsDayPath("ath1", "20270104" as "2027-01-04")).toThrow(/date/);
  });
});
