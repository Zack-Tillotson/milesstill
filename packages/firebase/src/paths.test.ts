import { describe, expect, it } from "vitest";
import {
  garminStatusPath,
  logPath,
  injuriesPath,
  injuryPath,
  injuryUpdatePath,
  injuryUpdatesPath,
  reflectionPath,
  reflectionsPath,
  logsDayPath,
  notificationPath,
  notificationsPath,
  planPath,
  privateGarminPath,
  racePath,
  raceCheckInPath,
  raceCheckInsPath,
  raceCommentPath,
  raceCommentsPath,
  raceLinkPath,
  workoutPath,
  workoutsDayPath,
  workoutsPath,
} from "./paths";

const ids = {
  uid: "uid1",
  athlete: "ath1",
  log: "log1",
  comment: "c1",
  uuid: "6f1c2a3e-1111-4444-8888-aaaaaaaaaaaa",
};

describe("paths", () => {
  it("builds the owner's plan and workout paths", () => {
    expect(planPath(ids.athlete)).toBe("plan/ath1");
    expect(workoutsPath(ids.athlete)).toBe("workouts/ath1");
    expect(workoutsDayPath(ids.athlete, "2027-01-04")).toBe("workouts/ath1/2027-01-04");
    expect(workoutPath(ids.athlete, "2027-01-04", "w9")).toBe("workouts/ath1/2027-01-04/w9");
  });

  it("builds the log, diary, and notification paths", () => {
    expect(logsDayPath(ids.athlete, "2027-01-04")).toBe("logs/ath1/2027-01-04");
    expect(logPath(ids.athlete, "2027-01-04", ids.log)).toBe("logs/ath1/2027-01-04/log1");
    expect(reflectionsPath(ids.athlete)).toBe("reflections/ath1");
    expect(reflectionPath(ids.athlete, "2027-01-04")).toBe("reflections/ath1/2027-01-04");
    expect(injuriesPath(ids.athlete)).toBe("injuries/ath1");
    expect(injuryPath(ids.athlete, "i1")).toBe("injuries/ath1/i1");
    expect(injuryUpdatesPath(ids.athlete, "i1")).toBe("injuryUpdates/ath1/i1");
    expect(injuryUpdatePath(ids.athlete, "i1", "u1")).toBe("injuryUpdates/ath1/i1/u1");
    expect(notificationsPath(ids.uid)).toBe("notifications/uid1");
    expect(notificationPath(ids.uid, "n1")).toBe("notifications/uid1/n1");
  });

  it("builds the Garmin paths, including the functions-only key", () => {
    expect(garminStatusPath(ids.athlete)).toBe("garminStatus/ath1");
    expect(privateGarminPath(ids.athlete)).toBe("private/garmin/ath1");
  });

  it("builds the Race Day paths: one race per owner, with check-ins under it", () => {
    expect(racePath(ids.athlete)).toBe("race/ath1");
    expect(raceCheckInsPath(ids.athlete)).toBe("race/ath1/checkIns");
    expect(raceCheckInPath(ids.athlete, "k1")).toBe("race/ath1/checkIns/k1");
    expect(raceLinkPath(ids.uuid)).toBe(`raceLinks/${ids.uuid}`);
    expect(raceCommentsPath(ids.athlete)).toBe("raceComments/ath1");
    expect(raceCommentPath(ids.athlete, "c1")).toBe("raceComments/ath1/c1");
  });
});

describe("path safety", () => {
  it("refuses an empty id", () => {
    expect(() => planPath("")).toThrow(/uid/);
  });

  it("refuses ids that would change the path", () => {
    expect(() => planPath("ath/1")).toThrow(/uid/);
    expect(() => planPath("a.b")).toThrow(/uid/);
    expect(() => planPath("$plan")).toThrow(/uid/);
    expect(() => planPath("[x]")).toThrow(/uid/);
    expect(() => planPath("a#b")).toThrow(/uid/);
    expect(() => workoutPath("ath1", "2027-01-04", "w.9")).toThrow(/workoutId/);
    expect(() => racePath("ath/1")).toThrow(/uid/);
    expect(() => raceCommentPath("ath1", "c.1")).toThrow(/commentId/);
  });

  it("refuses a date that is not a calendar day", () => {
    expect(() => workoutsDayPath("ath1", "2027-02-30")).toThrow(/date/);
    expect(() => logsDayPath("ath1", "20270104" as "2027-01-04")).toThrow(/date/);
  });
});
