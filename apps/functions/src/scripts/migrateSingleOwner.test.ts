import { describe, expect, it } from "vitest";
import {
  MigrationRefused,
  mapAgentScopes,
  parseMigrationArgs,
  planSingleOwnerMigration,
  runSingleOwnerMigration,
  type MigrationIO,
} from "../../scripts/migrateSingleOwner";
import { FakeAuth } from "../lib/testing/fakeAuth";
import { FakeDatabase } from "../lib/testing/fakeDatabase";

// Every date here is fixed by `NOW`, so the tests do not depend on the day they run.
const OWNER = "owner-1";
const EMAIL = "owner@example.com";
const OTHER = "athlete-2";
const NOW = Date.UTC(2027, 0, 10, 12, 0, 0); // today is 2027-01-10
const RACE_DATE = "2027-05-16";

/** The database as it was before the migration: the old plan, race, coach, key and notification shapes. */
function seedOldShape(db: FakeDatabase): void {
  // Two plans for the owner. plan-current covers today, plan-old does not. One plan belongs to another athlete.
  db.seed(`plans/${OWNER}/plan-current`, {
    id: "plan-current",
    athleteId: OWNER,
    coachId: OWNER,
    name: "Spring build",
    description: "Build to the half",
    startDate: "2027-01-01",
    endDate: "2027-06-30",
    createdAt: 90,
    updatedAt: 100,
  });
  db.seed(`plans/${OWNER}/plan-old`, {
    id: "plan-old",
    athleteId: OWNER,
    coachId: OWNER,
    name: "Summer",
    startDate: "2026-06-01",
    endDate: "2026-09-30",
    createdAt: 40,
    updatedAt: 50,
  });
  db.seed(`plans/${OTHER}/plan-other`, { id: "plan-other", athleteId: OTHER, coachId: OWNER, name: "Theirs", startDate: "2027-01-01", endDate: "2027-03-01", createdAt: 1, updatedAt: 1 });
  db.seed(`planDrafts/${OWNER}/draft-1`, { plan: { id: "draft-1", name: "Draft" }, workouts: {} });

  // Workouts: one of the kept plan, one of the other plan, one of the kept plan after the race, one more of the kept plan.
  db.seed(`workouts/${OWNER}/2027-01-12/w-1`, { id: "w-1", planId: "plan-current", athleteId: OWNER, date: "2027-01-12", title: "Easy 5", type: "easy", distanceMetres: 5000 });
  db.seed(`workouts/${OWNER}/2027-01-13/w-2`, { id: "w-2", planId: "plan-old", athleteId: OWNER, date: "2027-01-13", title: "Old long", type: "long", distanceMetres: 16000 });
  db.seed(`workouts/${OWNER}/2027-05-20/w-3`, { id: "w-3", planId: "plan-current", athleteId: OWNER, date: "2027-05-20", title: "After the race", type: "rest" });
  db.seed(`workouts/${OWNER}/2027-01-14/w-4`, { id: "w-4", planId: "plan-current", athleteId: OWNER, date: "2027-01-14", title: "Tempo", type: "tempo", distanceMetres: 8000 });

  // Runs. log-1 matches a kept workout. log-2 matches a workout of the other plan, so its match is cleared.
  db.seed(`logs/${OWNER}/2027-01-12/log-1`, { id: "log-1", athleteId: OWNER, date: "2027-01-12", source: "garmin", plannedWorkoutId: "w-1", matchedBy: "auto", distanceMetres: 5100, durationSeconds: 1700, createdAt: 1, updatedAt: 1 });
  db.seed(`logs/${OWNER}/2027-01-13/log-2`, { id: "log-2", athleteId: OWNER, date: "2027-01-13", source: "manual", plannedWorkoutId: "w-2", matchedBy: "auto", distanceMetres: 8000, durationSeconds: 2800, createdAt: 2, updatedAt: 2 });

  // The race the owner keeps (active, with a check-in and a comment) and a second, inactive race of the owner.
  db.seed(`raceEvents/${OWNER}/event-race`, {
    id: "event-race",
    athleteId: OWNER,
    name: "Spring Half",
    date: RACE_DATE,
    coachNotes: "Start slow",
    units: "mi",
    goalDistanceMetres: 21097,
    goalPaceSecondsPerKm: 300,
    linkId: "link-kept",
    shareFields: { notes: true, checkIns: true },
    commentsEnabled: true,
    active: true,
    deactivatesAt: Date.UTC(2027, 5, 17),
    createdAt: 80,
    checkIns: { "ci-1": { id: "ci-1", time: NOW, note: "Feeling fine", place: "Mile 3", source: "manual" } },
  });
  db.seed(`raceEvents/${OWNER}/event-other`, {
    id: "event-other",
    athleteId: OWNER,
    name: "Old 5K",
    date: "2026-10-01",
    linkId: "link-other",
    shareFields: { notes: false, checkIns: false },
    commentsEnabled: false,
    active: false,
    deactivatesAt: Date.UTC(2026, 9, 2),
    createdAt: 10,
    checkIns: { "ci-2": { id: "ci-2", time: NOW, note: "Old check-in", source: "manual" } },
  });
  db.seed(`raceEventOwner/event-race`, OWNER);
  db.seed(`raceEventOwner/event-other`, OWNER);
  db.seed("raceLinks/link-kept", { athleteId: OWNER, eventId: "event-race" });
  db.seed("raceLinks/link-other", { athleteId: OWNER, eventId: "event-other" });
  db.seed("raceComments/event-race/c-1", { id: "c-1", eventId: "event-race", authorName: "Sam", text: "Go!", status: "visible", createdAt: 5 });
  db.seed("raceComments/event-other/c-2", { id: "c-2", eventId: "event-other", authorName: "Jo", text: "Old", status: "visible", createdAt: 6 });

  // Coach-era paths, all removed.
  db.seed("relationships/coach-1/athlete-2", { coachId: "coach-1", athleteId: "athlete-2" });
  db.seed("athleteCoach/athlete-2", "coach-1");
  db.seed("invitations/inv-1", { email: "jo@example.com", coachId: "coach-1" });
  db.seed("applications/coach-2", { displayName: "Coach Two", status: "pending" });
  db.seed("coachDashboards/coach-1/athlete-2", { name: "Jo" });
  db.seed("coachProfiles/coach-1", { displayName: "Coach One" });
  db.seed(`conversations/${OWNER}/messages/m-1`, { text: "Hello" });
  db.seed(`comments/${OWNER}/log-1/c-9`, { text: "Nice run" });
  db.seed("templates/t-1", { name: "Base" });
  db.seed("private/adminLock", { holder: "coach-1" });

  // Two users, each with roles and status, which are removed. The profile stays.
  db.seed(`users/${OWNER}/roles`, { athlete: true, coach: true });
  db.seed(`users/${OWNER}/status`, "active");
  db.seed(`users/${OWNER}/profile`, { displayName: "Alex", email: EMAIL, createdAt: 1 });
  db.seed(`users/${OTHER}/roles`, { athlete: true });
  db.seed(`users/${OTHER}/status`, "active");
  db.seed(`users/${OTHER}/profile`, { displayName: "Jo", email: "jo@example.com", createdAt: 1 });

  // Garmin: the owner's stays connected. Another athlete's is connected, so it is disconnected but its data stays.
  db.seed(`garminStatus/${OWNER}`, { athleteId: OWNER, state: "connected", lastImportAt: 1 });
  db.seed(`garminStatus/${OTHER}`, { athleteId: OTHER, state: "connected", lastImportAt: 2 });
  db.seed(`private/garmin/${OTHER}`, { ciphertext: "kept" });

  // Notifications: one of a removed kind, one kept.
  db.seed(`notifications/${OWNER}/n-1`, { id: "n-1", kind: "message", title: "New message", createdAt: 1 });
  db.seed(`notifications/${OWNER}/n-2`, { id: "n-2", kind: "import", title: "Imported", createdAt: 2 });

  // Agent keys. key-1 has old scopes and some that stay. key-2 has only removed scopes, so it is revoked. key-3 is revoked
  // already, and its old scope is still mapped so the Account page can show it.
  db.seed(`private/agentKeys/${OWNER}/key-1`, {
    name: "Claude",
    scopes: ["notes:read", "plans:write", "messages:read", "runs:read"],
    createdAt: 1,
    expiresAt: 9_000_000_000_000,
    secretHash: "h1",
  });
  db.seed(`private/agentKeys/${OWNER}/key-2`, { name: "Old coach", scopes: ["roster:read", "messages:write"], createdAt: 1, expiresAt: 9_000_000_000_000, secretHash: "h2" });
  db.seed(`private/agentKeys/${OWNER}/key-3`, { name: "Retired", scopes: ["notes:write"], createdAt: 1, expiresAt: 9_000_000_000_000, revokedAt: 5, secretHash: "h3" });
  db.seed("private/agentKeyIndex/key-1", OWNER);
}

function fixture(): { db: FakeDatabase; auth: FakeAuth } {
  const db = new FakeDatabase();
  const auth = new FakeAuth();
  auth.addUser({ uid: OWNER, email: EMAIL });
  auth.addUser({ uid: OTHER, email: "jo@example.com" });
  seedOldShape(db);
  return { db, auth };
}

/** The Admin-shaped I/O the runner uses, over the fakes. Records every update, and refuses to overwrite a backup. */
function ioFor(db: FakeDatabase, auth: FakeAuth, backups = new Map<string, string>(), updates: Record<string, unknown>[] = []): MigrationIO {
  return {
    db: {
      ref: (path) => {
        const ref = db.ref(path);
        return {
          get: () => ref.get(),
          update: async (values) => {
            updates.push(values);
            return ref.update(values);
          },
        };
      },
    },
    auth,
    writeBackup: async (path, text) => {
      if (backups.has(path)) throw new Error(`The backup file already exists: ${path}`);
      backups.set(path, text);
    },
  };
}

describe("planSingleOwnerMigration", () => {
  it("plans writes from the old shape, and plans nothing once migrated", async () => {
    const { db, auth } = fixture();
    const before = db.value("");
    const { writes, report } = planSingleOwnerMigration(before, { ownerUid: OWNER, now: NOW });
    expect(writes).toHaveProperty(`plan/${OWNER}`);
    expect(report.changed).toBe(true);

    await runSingleOwnerMigration(ioFor(db, auth), { email: EMAIL, apply: true, now: NOW, backupPath: "first.json" });
    expect(planSingleOwnerMigration(db.value(""), { ownerUid: OWNER, now: NOW }).writes).toEqual({});
  });

  it("maps scopes to the current set, and drops the ones that are gone", () => {
    expect(mapAgentScopes(["notes:read", "notes:write", "plans:write", "messages:read", "roster:read", "athletes:read", "runs:read", "runs:read", "nonsense"])).toEqual([
      "diary:read",
      "diary:write",
      "plan:write",
      "runs:read",
    ]);
  });
});

describe("runSingleOwnerMigration: dry run", () => {
  it("reads, reports and writes nothing", async () => {
    const { db, auth } = fixture();
    const before = db.value("");
    const updates: Record<string, unknown>[] = [];
    const backups = new Map<string, string>();

    const run = await runSingleOwnerMigration(ioFor(db, auth, backups, updates), { email: EMAIL, apply: false, now: NOW });

    expect(updates).toEqual([]);
    expect(backups.size).toBe(0);
    expect(db.value("")).toEqual(before);
    expect(auth.revoked).toEqual([]);
    expect(auth.claims.size).toBe(0);
    expect(run).toMatchObject({ mode: "dry-run", owner: OWNER, ownerClaim: "would set" });
    expect(run.report).toMatchObject({
      plan: { kept: "plan-current", endDate: RACE_DATE, otherPlansDeleted: ["plan-old"] },
      race: { kept: "event-race", otherEventsDeleted: ["event-other"], checkInsMoved: 1 },
      links: { kept: "link-kept", deleted: ["link-other"] },
      comments: { moved: 1, deleted: 1 },
      garminDisconnected: [OTHER],
      notificationsDeleted: 1,
      changed: true,
    });
    expect(run.report.workouts.deletedOtherPlan).toEqual([`workouts/${OWNER}/2027-01-13/w-2`]);
    expect(run.report.workouts.deletedAfterRace).toEqual([`workouts/${OWNER}/2027-05-20/w-3`]);
    expect(run.report.runs.cleared).toEqual([`logs/${OWNER}/2027-01-13/log-2`]);
    expect(run.report.race.fieldsDropped.sort()).toEqual(["athleteId", "id"]);
  });
});

describe("runSingleOwnerMigration: apply", () => {
  it("backs up, sets the claim, and writes the new shape", async () => {
    const { db, auth } = fixture();
    const original = db.value("");
    const backups = new Map<string, string>();

    const run = await runSingleOwnerMigration(ioFor(db, auth, backups), { email: EMAIL, apply: true, now: NOW, backupPath: "backup.json" });

    expect(JSON.parse(backups.get("backup.json") as string)).toEqual(original);
    expect(auth.claims.get(OWNER)).toEqual({ owner: true });
    expect(auth.revoked).toEqual([OWNER]);
    expect(run).toMatchObject({ mode: "apply", ownerClaim: "set", backup: "backup.json", verification: { writesLeft: 0 } });

    // The plan: the kept one, ending on race day, with no name or coach.
    expect(db.value(`plan/${OWNER}`)).toEqual({
      startDate: "2027-01-01",
      endDate: RACE_DATE,
      description: "Build to the half",
      createdAt: 90,
      updatedAt: NOW,
    });
    expect(db.value("plans")).toBeNull();
    expect(db.value("planDrafts")).toBeNull();

    // Workouts: only the kept plan's, without planId, and none after the race.
    expect(db.value(`workouts/${OWNER}/2027-01-12/w-1`)).toMatchObject({ id: "w-1", title: "Easy 5" });
    expect(db.value(`workouts/${OWNER}/2027-01-12/w-1`)).not.toHaveProperty("planId");
    expect(db.value(`workouts/${OWNER}/2027-01-14/w-4`)).not.toHaveProperty("planId");
    expect(db.value(`workouts/${OWNER}/2027-01-13/w-2`)).toBeNull();
    expect(db.value(`workouts/${OWNER}/2027-05-20/w-3`)).toBeNull();

    // Runs: log-2 keeps the run and loses the match to the deleted workout. log-1 keeps its match.
    expect(db.value(`logs/${OWNER}/2027-01-13/log-2`)).toMatchObject({ distanceMetres: 8000, durationSeconds: 2800 });
    expect(db.value(`logs/${OWNER}/2027-01-13/log-2`)).not.toHaveProperty("plannedWorkoutId");
    expect(db.value(`logs/${OWNER}/2027-01-13/log-2`)).not.toHaveProperty("matchedBy");
    expect(db.value(`logs/${OWNER}/2027-01-12/log-1`)).toMatchObject({ plannedWorkoutId: "w-1", matchedBy: "auto" });

    // The race: notes renamed, the check-in moved in, the old id and athlete dropped.
    const race = db.value(`race/${OWNER}`);
    expect(race).toMatchObject({ name: "Spring Half", date: RACE_DATE, notes: "Start slow", units: "mi", linkId: "link-kept", updatedAt: NOW });
    expect(race).not.toHaveProperty("coachNotes");
    expect(race).not.toHaveProperty("id");
    expect(race).not.toHaveProperty("athleteId");
    expect(db.value(`race/${OWNER}/checkIns/ci-1`)).toMatchObject({ note: "Feeling fine" });
    expect(db.value("raceEvents")).toBeNull();
    expect(db.value("raceEventOwner")).toBeNull();

    // Links: the kept link now names the owner. The other race's link is gone.
    expect(db.value("raceLinks/link-kept")).toEqual({ athleteId: OWNER });
    expect(db.value("raceLinks/link-other")).toBeNull();

    // Comments: moved to the owner's uid, without eventId. The other race's comments are gone.
    expect(db.value(`raceComments/${OWNER}`)).toEqual({ "c-1": { id: "c-1", authorName: "Sam", text: "Go!", status: "visible", createdAt: 5 } });
    expect(db.value("raceComments/event-race")).toBeNull();
    expect(db.value("raceComments/event-other")).toBeNull();

    // Removed paths.
    for (const path of ["relationships", "athleteCoach", "invitations", "applications", "coachDashboards", "coachProfiles", "conversations", "comments", "templates", "private/adminLock"]) {
      expect(db.value(path), path).toBeNull();
    }
    expect(db.value(`users/${OWNER}/roles`)).toBeNull();
    expect(db.value(`users/${OWNER}/status`)).toBeNull();
    expect(db.value(`users/${OTHER}/roles`)).toBeNull();
    expect(db.value(`users/${OWNER}/profile`)).toMatchObject({ displayName: "Alex" });

    // Notifications: the removed kind is gone, the import one stays.
    expect(db.value(`notifications/${OWNER}/n-1`)).toBeNull();
    expect(db.value(`notifications/${OWNER}/n-2`)).toMatchObject({ kind: "import" });

    // Other accounts: disconnected, data kept. The owner's Garmin is untouched.
    expect(db.value(`garminStatus/${OTHER}`)).toMatchObject({ state: "disconnected", lastImportAt: 2 });
    expect(db.value(`garminStatus/${OWNER}`)).toMatchObject({ state: "connected" });
    expect(db.value(`private/garmin/${OTHER}`)).toEqual({ ciphertext: "kept" });

    // Agent keys: scopes mapped, a key with no scope left is revoked, an already revoked key keeps its time.
    const key1 = db.value(`private/agentKeys/${OWNER}/key-1`);
    expect(key1).toMatchObject({ scopes: ["diary:read", "plan:write", "runs:read"], secretHash: "h1" });
    expect(key1).not.toHaveProperty("revokedAt");
    const key2 = db.value(`private/agentKeys/${OWNER}/key-2`);
    expect(key2).toMatchObject({ revokedAt: NOW });
    expect(key2).not.toHaveProperty("scopes");
    expect(db.value(`private/agentKeys/${OWNER}/key-3`)).toMatchObject({ scopes: ["diary:write"], revokedAt: 5 });
    expect(run.report.agentKeys.map((key) => key.keyId)).toEqual(["key-1", "key-2", "key-3"]);

    // The report: the race's other event and the link are listed.
    expect(run.report.race.otherEventsDeleted).toEqual(["event-other"]);
    expect(run.report.links.kept).toBe("link-kept");
  });

  it("running apply again on the result changes nothing", async () => {
    const { db, auth } = fixture();
    await runSingleOwnerMigration(ioFor(db, auth), { email: EMAIL, apply: true, now: NOW, backupPath: "first.json" });
    const migrated = db.value("");
    const updates: Record<string, unknown>[] = [];

    const again = await runSingleOwnerMigration(ioFor(db, auth, new Map(), updates), { email: EMAIL, apply: true, now: NOW, backupPath: "second.json" });

    expect(again.ownerClaim).toBe("already set");
    expect(again.report.changed).toBe(false);
    expect(again.report.message).toMatch(/Nothing to change/);
    expect(again.applied).toEqual({ writes: 0 });
    expect(again.verification).toEqual({ writesLeft: 0 });
    expect(updates).toEqual([]);
    expect(db.value("")).toEqual(migrated);
    expect(auth.revoked).toEqual([OWNER]);
  });
});

describe("runSingleOwnerMigration: refusals", () => {
  it("refuses several active plans without --plan, and writes nothing", async () => {
    const { db, auth } = fixture();
    // plan-b also covers today, so there are two active plans.
    db.seed(`plans/${OWNER}/plan-b`, { id: "plan-b", athleteId: OWNER, coachId: OWNER, name: "Other", startDate: "2027-01-05", endDate: "2027-02-28", createdAt: 1, updatedAt: 200 });
    const before = db.value("");
    const updates: Record<string, unknown>[] = [];
    const backups = new Map<string, string>();

    const attempt = runSingleOwnerMigration(ioFor(db, auth, backups, updates), { email: EMAIL, apply: true, now: NOW, backupPath: "b.json" });
    await expect(attempt).rejects.toBeInstanceOf(MigrationRefused);
    await expect(attempt).rejects.toThrow(/--plan/);
    expect(db.value("")).toEqual(before);
    expect(updates).toEqual([]);
    expect(backups.size).toBe(0);
    expect(auth.revoked).toEqual([]);
  });

  it("keeps the plan named by --plan when several are active", async () => {
    const { db, auth } = fixture();
    db.seed(`plans/${OWNER}/plan-b`, { id: "plan-b", athleteId: OWNER, coachId: OWNER, name: "Other", startDate: "2027-01-05", endDate: "2027-02-28", createdAt: 1, updatedAt: 200 });

    const run = await runSingleOwnerMigration(ioFor(db, auth), { email: EMAIL, apply: false, now: NOW, planId: "plan-b" });

    expect(run.report.plan).toMatchObject({ kept: "plan-b", otherPlansDeleted: ["plan-current", "plan-old"] });
  });

  it("refuses several active races without --race, and writes nothing", async () => {
    const { db, auth } = fixture();
    db.seed(`raceEvents/${OWNER}/event-other/active`, true);
    const before = db.value("");

    await expect(runSingleOwnerMigration(ioFor(db, auth), { email: EMAIL, apply: true, now: NOW, backupPath: "b.json" })).rejects.toThrow(/--race/);
    expect(db.value("")).toEqual(before);
  });

  it("stops with a report when there is a plan but no race, and writes nothing", async () => {
    const { db, auth } = fixture();
    db.seed("raceEvents", null);
    const before = db.value("");
    const updates: Record<string, unknown>[] = [];
    const backups = new Map<string, string>();

    const attempt = runSingleOwnerMigration(ioFor(db, auth, backups, updates), { email: EMAIL, apply: true, now: NOW, backupPath: "c.json" });
    await expect(attempt).rejects.toBeInstanceOf(MigrationRefused);
    await expect(attempt).rejects.toThrow(/no race/);
    expect(db.value("")).toEqual(before);
    expect(updates).toEqual([]);
    expect(backups.size).toBe(0);
  });

  it("refuses an apply without --backup, and writes nothing", async () => {
    const { db, auth } = fixture();
    const before = db.value("");
    const updates: Record<string, unknown>[] = [];

    await expect(runSingleOwnerMigration(ioFor(db, auth, new Map(), updates), { email: EMAIL, apply: true, now: NOW })).rejects.toThrow(/--backup/);
    expect(db.value("")).toEqual(before);
    expect(updates).toEqual([]);
    expect(auth.revoked).toEqual([]);
  });

  it("refuses to overwrite an existing backup, and writes nothing", async () => {
    const { db, auth } = fixture();
    const before = db.value("");
    const updates: Record<string, unknown>[] = [];
    const backups = new Map([["taken.json", "older backup"]]);

    await expect(runSingleOwnerMigration(ioFor(db, auth, backups, updates), { email: EMAIL, apply: true, now: NOW, backupPath: "taken.json" })).rejects.toThrow(/already exists/);
    expect(backups.get("taken.json")).toBe("older backup");
    expect(db.value("")).toEqual(before);
    expect(updates).toEqual([]);
    expect(auth.revoked).toEqual([]);
  });

  it("stops when no account has the email", async () => {
    const { db, auth } = fixture();
    await expect(runSingleOwnerMigration(ioFor(db, auth), { email: "nobody@example.com", apply: false, now: NOW })).rejects.toThrow(/No Firebase Auth account/);
  });
});

describe("parseMigrationArgs", () => {
  it("reads the flags, and ignores the separator pnpm passes", () => {
    expect(parseMigrationArgs(["--", "--email", EMAIL, "--plan", "plan-b", "--race", "event-race"])).toMatchObject({
      email: EMAIL,
      planId: "plan-b",
      raceId: "event-race",
      apply: false,
    });
    expect(parseMigrationArgs(["--email", EMAIL, "--apply", "--backup", "backup.json"])).toMatchObject({ apply: true, backupPath: "backup.json" });
  });

  it("refuses an apply without --backup, a backup without an apply, and a missing email", () => {
    expect(() => parseMigrationArgs(["--email", EMAIL, "--apply"])).toThrow(/--backup/);
    expect(() => parseMigrationArgs(["--email", EMAIL, "--backup", "backup.json"])).toThrow(/only used with --apply/);
    expect(() => parseMigrationArgs(["--apply", "--backup", "backup.json"])).toThrow(/--email/);
    expect(() => parseMigrationArgs(["--email", EMAIL, "--frobnicate"])).toThrow(/Unknown argument/);
  });
});
