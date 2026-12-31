// One-off migration of the production database to the single-owner shape (ADR-026, ADR-027). The owner runs it once,
// after a backup. It is a dry run by default: it reads the database, works out every change and prints a JSON report.
// With --apply it first writes a backup of the whole database to the --backup file (refused if that file exists), then
// makes one multi-path update, then reads the database again and reports what is still left to change (nothing, on a
// clean run). Running it again on the migrated data changes nothing.
//
//   pnpm --filter @milesstill/functions migrate-single-owner -- --email owner@example.com
//   pnpm --filter @milesstill/functions migrate-single-owner -- --email owner@example.com --plan <planId> --race <eventId>
//   pnpm --filter @milesstill/functions migrate-single-owner -- --email owner@example.com --apply --backup ./backup-single-owner.json
//
// The planner (planSingleOwnerMigration) is pure: it takes the database as a JSON tree and returns the writes. The runner
// (runSingleOwnerMigration) does its I/O through MigrationIO, so the tests drive it with the in-memory fakes. The old shapes
// are spelled out here because paths.ts no longer has them. They are the shapes on the branch base (da97182).
import { writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { isAgentScope, type AgentScope } from "@milesstill/identity/model/agentKeys";
import { NOTIFICATION_KINDS } from "@milesstill/messaging/model";
import { isDateKey } from "@milesstill/shared";
import { utcDateKey } from "../src/lib/dates";

type Node = Record<string, any>;

/** Old scope names that were renamed. Any other scope that is not a current one is dropped (messages, roster, athletes). */
const RENAMED_SCOPES: Record<string, string> = {
  "notes:read": "diary:read",
  "notes:write": "diary:write",
  "plans:write": "plan:write",
};

/**
 * Old top-level paths the single-owner model no longer has, deleted whole. `raceEvents` and `raceEventOwner` are in the
 * list too, but the owner's race is moved out of `raceEvents` first, and everything else under them is deleted.
 */
const REMOVED_PATHS = [
  "relationships",
  "athleteCoach",
  "invitations",
  "applications",
  "coachDashboards",
  "coachProfiles",
  "plans",
  "planDrafts",
  "conversations",
  "comments",
  "templates",
  "raceEventOwner",
  "raceEvents",
  "private/adminLock",
] as const;

/** Fields of an old plan that the new `plan/{uid}` keeps. The end date comes from the race. `updatedAt` is set to now. */
const PLAN_FIELDS = ["startDate", "endDate", "description", "createdAt", "updatedAt"] as const;
/** Fields of an old race event that the new `race/{uid}` keeps. `coachNotes` becomes `notes`, and `checkIns` moves in. */
const RACE_FIELDS = [
  "name",
  "date",
  "units",
  "goalDistanceMetres",
  "goalPaceSecondsPerKm",
  "linkId",
  "shareFields",
  "commentsEnabled",
  "active",
  "deactivatesAt",
  "createdAt",
] as const;
/** Fields of an old follower comment that the new `raceComments/{uid}/{id}` keeps. `eventId` goes. */
const COMMENT_FIELDS = ["id", "authorName", "text", "status", "createdAt"] as const;
/** Garmin states that mean the account is still connected to Garmin. */
const CONNECTED_GARMIN_STATES = ["connected", "needs-reconnect"];

export type MigrationOptions = {
  /** The owner's uid, found by email. */
  ownerUid: string;
  /** Epoch milliseconds. Decides which plan is active today, and stamps updatedAt and revokedAt. */
  now: number;
  /** The plan to keep, when the choice would otherwise be ambiguous. */
  planId?: string;
  /** The race to keep, when the choice would otherwise be ambiguous. */
  raceId?: string;
};

export type MigrationReport = {
  owner: string;
  plan: {
    kept: string | null;
    startDate?: string;
    endDate?: string;
    otherPlansDeleted: string[];
    fieldsDropped: string[];
    /** Set when the plan already exists and only its end date had to follow the race. */
    endDateSynced?: string;
  };
  workouts: {
    kept: number;
    /** Workouts of the kept plan that lost their planId. */
    planIdStripped: number;
    /** Workouts that never had a planId, kept as they are. */
    withoutPlanKept: number;
    deletedOtherPlan: string[];
    deletedAfterRace: string[];
  };
  runs: {
    /** Runs whose planned workout was deleted. The run stays, with its planned workout and match cleared. */
    cleared: string[];
  };
  race: {
    kept: string | null;
    name?: string;
    date?: string;
    checkInsMoved: number;
    renamed: string[];
    fieldsDropped: string[];
    otherEventsDeleted: string[];
  };
  links: { kept: string | null; deleted: string[] };
  comments: { moved: number; deleted: number; fieldsDropped: string[] };
  /** Whole paths and per-user paths removed, not counting notifications (see notificationsDeleted). */
  pathsDeleted: string[];
  notificationsDeleted: number;
  /** Other accounts whose Garmin connection was set to disconnected. Their data is left in place. */
  garminDisconnected: string[];
  /** Owner keys whose scopes changed, or that were revoked because no scope was left. */
  agentKeys: { keyId: string; name: string; scopesBefore: string[]; scopesAfter: string[]; revokedNow: boolean }[];
  writes: number;
  changed: boolean;
  message: string;
};

/** Raised when the migration must stop without writing, for example when the choice of plan or race is ambiguous. */
export class MigrationRefused extends Error {
  constructor(
    message: string,
    readonly candidates: unknown[] = [],
  ) {
    super(message);
    this.name = "MigrationRefused";
  }
}

function isObject(value: unknown): value is Node {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

/** The children of a node, or an empty node when there are none. */
function childrenOf(value: unknown): Node {
  return isObject(value) ? value : {};
}

/** The node at a path of keys, or undefined. */
function at(node: unknown, ...segments: string[]): any {
  return segments.reduce<unknown>((current, segment) => (isObject(current) ? current[segment] : undefined), node);
}

function pick(source: Node, fields: readonly string[]): Node {
  const out: Node = {};
  for (const field of fields) if (source[field] !== undefined) out[field] = source[field];
  return out;
}

/** The keys of a node that are neither kept nor renamed. These are the fields the migration drops. */
function droppedFields(source: Node, kept: readonly string[], extra: readonly string[] = []): string[] {
  return Object.keys(source).filter((key) => !kept.includes(key) && !extra.includes(key));
}

function definedOnly(value: Node): Node {
  return Object.fromEntries(Object.entries(value).filter(([, entry]) => entry !== undefined));
}

function sameList(a: readonly string[], b: readonly string[]): boolean {
  return a.length === b.length && a.every((entry, index) => entry === b[index]);
}

/** Old scope names mapped to the current ones. Duplicates are removed. Anything that is not a current scope is dropped. */
export function mapAgentScopes(scopes: readonly unknown[]): AgentScope[] {
  const mapped: AgentScope[] = [];
  for (const scope of scopes) {
    const next = typeof scope === "string" && RENAMED_SCOPES[scope] !== undefined ? RENAMED_SCOPES[scope] : scope;
    if (isAgentScope(next) && !mapped.includes(next)) mapped.push(next);
  }
  return mapped;
}

function emptyReport(owner: string): MigrationReport {
  return {
    owner,
    plan: { kept: null, otherPlansDeleted: [], fieldsDropped: [] },
    workouts: { kept: 0, planIdStripped: 0, withoutPlanKept: 0, deletedOtherPlan: [], deletedAfterRace: [] },
    runs: { cleared: [] },
    race: { kept: null, checkInsMoved: 0, renamed: [], fieldsDropped: [], otherEventsDeleted: [] },
    links: { kept: null, deleted: [] },
    comments: { moved: 0, deleted: 0, fieldsDropped: [] },
    pathsDeleted: [],
    notificationsDeleted: 0,
    garminDisconnected: [],
    agentKeys: [],
    writes: 0,
    changed: false,
    message: "",
  };
}

/**
 * The migration as writes, from a snapshot of the whole database. A write value of null removes that path. The planner
 * writes only what differs from the target shape, so running it on migrated data returns no writes. It does not touch its
 * input. It throws MigrationRefused when the choice is ambiguous or the data cannot be migrated safely.
 */
export function planSingleOwnerMigration(
  snapshot: unknown,
  options: MigrationOptions,
): { writes: Record<string, unknown>; report: MigrationReport } {
  const root = childrenOf(snapshot);
  const uid = options.ownerUid;
  const today = utcDateKey(options.now);
  const writes: Record<string, unknown> = {};
  const report = emptyReport(uid);
  const remove = (path: string) => {
    writes[path] = null;
  };

  // 1. The plan to keep. An old plan is active when its dates cover today.
  const oldPlans = childrenOf(at(root, "plans", uid));
  const planIds = Object.keys(oldPlans).sort();
  const covers = (plan: Node) => typeof plan.startDate === "string" && plan.startDate <= today && today <= plan.endDate;
  const planCandidates = planIds.map((id) => ({
    id,
    name: oldPlans[id]?.name,
    startDate: oldPlans[id]?.startDate,
    endDate: oldPlans[id]?.endDate,
    updatedAt: oldPlans[id]?.updatedAt,
    activeToday: covers(oldPlans[id]),
  }));
  let keptPlanId: string | undefined;
  if (planIds.length > 0) {
    if (options.planId !== undefined) {
      if (!planIds.includes(options.planId)) {
        throw new MigrationRefused(`--plan ${options.planId} is not one of the owner's plans.`, planCandidates);
      }
      keptPlanId = options.planId;
    } else if (planIds.length === 1) {
      keptPlanId = planIds[0];
    } else {
      const active = planIds.filter((id) => covers(oldPlans[id]));
      if (active.length !== 1) {
        throw new MigrationRefused(
          active.length > 1
            ? "Several plans are active today. Pass --plan <id> to keep one. The others are deleted."
            : "Several plans, and none is active today. Pass --plan <id> to keep one. The others are deleted.",
          planCandidates,
        );
      }
      keptPlanId = active[0];
    }
  }

  // 2. The race to keep. The owner has one race, so an ambiguous choice is refused, not guessed.
  const oldEvents = childrenOf(at(root, "raceEvents", uid));
  const eventIds = Object.keys(oldEvents).sort();
  const raceCandidates = eventIds.map((id) => ({
    id,
    name: oldEvents[id]?.name,
    date: oldEvents[id]?.date,
    active: oldEvents[id]?.active === true,
  }));
  let keptEventId: string | undefined;
  if (eventIds.length > 0) {
    if (options.raceId !== undefined) {
      if (!eventIds.includes(options.raceId)) {
        throw new MigrationRefused(`--race ${options.raceId} is not one of the owner's races.`, raceCandidates);
      }
      keptEventId = options.raceId;
    } else {
      const active = eventIds.filter((id) => oldEvents[id]?.active === true);
      if (active.length !== 1) {
        throw new MigrationRefused(
          active.length > 1
            ? "Several races are active. Pass --race <id> to keep one. The others are deleted."
            : "No race is active. Pass --race <id> to keep one. The others are deleted.",
          raceCandidates,
        );
      }
      keptEventId = active[0];
    }
  }
  const keptEvent: Node | undefined = keptEventId !== undefined ? oldEvents[keptEventId] : undefined;
  const existingRace = childrenOf(at(root, "race"))[uid];
  const existingPlan = childrenOf(at(root, "plan"))[uid];

  if (keptEvent !== undefined && existingRace !== undefined) {
    throw new MigrationRefused(`race/${uid} already exists, so the old race would overwrite it. Nothing was written.`);
  }
  if (keptPlanId !== undefined && existingPlan !== undefined) {
    throw new MigrationRefused(`plan/${uid} already exists, so the old plan would overwrite it. Nothing was written.`);
  }
  if (keptEvent !== undefined && !isDateKey(keptEvent.date)) {
    throw new MigrationRefused("The race has no valid date. Nothing was written.");
  }
  const raceDate: string | undefined = keptEvent !== undefined ? keptEvent.date : existingRace?.date;
  if ((keptPlanId !== undefined || existingPlan !== undefined) && raceDate === undefined) {
    // The plan ends on race day, so without a race the plan has no end. Stop, and write nothing.
    throw new MigrationRefused(
      "The owner has a plan but no race. The plan ends on race day, so the migration stops here and writes nothing. Create the race first, then run it again.",
      planCandidates,
    );
  }
  if (keptPlanId !== undefined && raceDate !== undefined && oldPlans[keptPlanId].startDate > raceDate) {
    throw new MigrationRefused("The plan starts after the race date, so it cannot end on race day. Nothing was written.");
  }

  // 3. The plan.
  if (keptPlanId !== undefined) {
    const old = oldPlans[keptPlanId];
    writes[`plan/${uid}`] = definedOnly({
      startDate: old.startDate,
      endDate: raceDate,
      description: old.description,
      createdAt: old.createdAt ?? options.now,
      updatedAt: options.now,
    });
    report.plan = {
      kept: keptPlanId,
      startDate: old.startDate,
      endDate: raceDate,
      otherPlansDeleted: planIds.filter((id) => id !== keptPlanId),
      fieldsDropped: droppedFields(old, PLAN_FIELDS),
    };
  } else if (existingPlan !== undefined && raceDate !== undefined && existingPlan.endDate !== raceDate) {
    writes[`plan/${uid}/endDate`] = raceDate;
    report.plan = { kept: null, otherPlansDeleted: [], fieldsDropped: [], endDateSynced: raceDate };
  }

  // 4. The race, and its link and comments. The link is kept, so a link already shared keeps working.
  const keptLinkId: string | undefined =
    keptEvent !== undefined ? keptEvent.linkId : typeof existingRace?.linkId === "string" ? existingRace.linkId : undefined;
  if (keptEvent !== undefined) {
    if (typeof keptEvent.linkId !== "string" || keptEvent.linkId.length === 0) {
      throw new MigrationRefused("The race has no link id, so its share link cannot be kept. Nothing was written.");
    }
    const checkIns = childrenOf(keptEvent.checkIns);
    const checkInCount = Object.keys(checkIns).length;
    writes[`race/${uid}`] = definedOnly({
      ...pick(keptEvent, RACE_FIELDS),
      notes: keptEvent.coachNotes ? keptEvent.coachNotes : undefined,
      updatedAt: options.now,
      checkIns: checkInCount > 0 ? checkIns : undefined,
    });
    report.race = {
      kept: keptEventId ?? null,
      name: keptEvent.name,
      date: keptEvent.date,
      checkInsMoved: checkInCount,
      renamed: keptEvent.coachNotes !== undefined ? ["coachNotes -> notes"] : [],
      fieldsDropped: droppedFields(keptEvent, RACE_FIELDS, ["checkIns", "coachNotes"]),
      otherEventsDeleted: eventIds.filter((id) => id !== keptEventId),
    };
    writes[`raceLinks/${keptLinkId}`] = { athleteId: uid };
    report.links.kept = keptLinkId ?? null;
  } else {
    report.race.otherEventsDeleted = eventIds;
  }

  for (const linkId of Object.keys(childrenOf(at(root, "raceLinks")))) {
    if (linkId !== keptLinkId) {
      remove(`raceLinks/${linkId}`);
      report.links.deleted.push(linkId);
    }
  }

  const oldComments = childrenOf(at(root, "raceComments"));
  const movedComments: Node = {};
  const commentFieldsDropped = new Set<string>();
  for (const eventId of Object.keys(oldComments)) {
    // `raceComments/{uid}` is the new home. On migrated data it is already there, so it is left alone.
    if (eventId === uid) continue;
    const eventComments = childrenOf(oldComments[eventId]);
    const count = Object.keys(eventComments).length;
    if (eventId === keptEventId) {
      for (const [commentId, comment] of Object.entries(eventComments)) {
        movedComments[commentId] = pick(childrenOf(comment), COMMENT_FIELDS);
        for (const field of droppedFields(childrenOf(comment), COMMENT_FIELDS)) commentFieldsDropped.add(field);
      }
      report.comments.moved += count;
    } else {
      report.comments.deleted += count;
    }
    remove(`raceComments/${eventId}`);
  }
  if (Object.keys(movedComments).length > 0) {
    writes[`raceComments/${uid}`] = { ...childrenOf(at(root, "raceComments", uid)), ...movedComments };
  }
  report.comments.fieldsDropped = [...commentFieldsDropped];

  // 5. Workouts. Keep only the kept plan's, and drop any workout after the race. Runs that pointed at a deleted workout
  // lose the match and stay.
  const workouts = childrenOf(at(root, "workouts", uid));
  const deletedWorkoutIds = new Set<string>();
  for (const date of Object.keys(workouts)) {
    for (const workoutId of Object.keys(childrenOf(workouts[date]))) {
      const path = `workouts/${uid}/${date}/${workoutId}`;
      const workout = childrenOf(workouts[date][workoutId]);
      if (raceDate !== undefined && date > raceDate) {
        remove(path);
        report.workouts.deletedAfterRace.push(path);
        deletedWorkoutIds.add(workoutId);
      } else if (workout.planId !== undefined) {
        if (workout.planId === keptPlanId) {
          remove(`${path}/planId`);
          report.workouts.planIdStripped += 1;
          report.workouts.kept += 1;
        } else {
          remove(path);
          report.workouts.deletedOtherPlan.push(path);
          deletedWorkoutIds.add(workoutId);
        }
      } else {
        report.workouts.withoutPlanKept += 1;
        report.workouts.kept += 1;
      }
    }
  }

  const logs = childrenOf(at(root, "logs", uid));
  for (const date of Object.keys(logs)) {
    for (const logId of Object.keys(childrenOf(logs[date]))) {
      const log = childrenOf(logs[date][logId]);
      if (typeof log.plannedWorkoutId === "string" && deletedWorkoutIds.has(log.plannedWorkoutId)) {
        const path = `logs/${uid}/${date}/${logId}`;
        remove(`${path}/plannedWorkoutId`);
        if (log.matchedBy !== undefined) remove(`${path}/matchedBy`);
        report.runs.cleared.push(path);
      }
    }
  }

  // 6. Paths the new model no longer has.
  for (const path of REMOVED_PATHS) {
    if (at(root, ...path.split("/")) !== undefined) {
      remove(path);
      report.pathsDeleted.push(path);
    }
  }
  const users = childrenOf(root.users);
  for (const userId of Object.keys(users)) {
    const user = childrenOf(users[userId]);
    for (const field of ["roles", "status"]) {
      if (user[field] !== undefined) {
        const path = `users/${userId}/${field}`;
        remove(path);
        report.pathsDeleted.push(path);
      }
    }
  }
  const notifications = childrenOf(root.notifications);
  for (const userId of Object.keys(notifications)) {
    for (const notificationId of Object.keys(childrenOf(notifications[userId]))) {
      const kind = childrenOf(notifications[userId][notificationId]).kind;
      if (!(NOTIFICATION_KINDS as readonly unknown[]).includes(kind)) {
        remove(`notifications/${userId}/${notificationId}`);
        report.notificationsDeleted += 1;
      }
    }
  }

  // 7. Other accounts keep their data. Their Garmin connection is set to disconnected, because the owner no longer
  // connects anyone else.
  const garmin = childrenOf(root.garminStatus);
  for (const athleteId of Object.keys(garmin)) {
    if (athleteId === uid) continue;
    if (CONNECTED_GARMIN_STATES.includes(garmin[athleteId]?.state)) {
      writes[`garminStatus/${athleteId}/state`] = "disconnected";
      report.garminDisconnected.push(athleteId);
    }
  }

  // 8. The owner's agent keys. Scopes are mapped for every key, revoked ones too: the Account page lists revoked keys,
  // and it can only show scopes that exist. A key left with no scope is revoked.
  const keys = childrenOf(at(root, "private", "agentKeys", uid));
  for (const keyId of Object.keys(keys)) {
    const key = childrenOf(keys[keyId]);
    const before: string[] = Array.isArray(key.scopes) ? key.scopes : [];
    const after = mapAgentScopes(before);
    const scopesChanged = !sameList(before, after);
    const revokeNow = key.revokedAt === undefined && after.length === 0;
    if (!scopesChanged && !revokeNow) continue;
    const base = `private/agentKeys/${uid}/${keyId}`;
    if (scopesChanged) writes[`${base}/scopes`] = after.length > 0 ? after : null;
    if (revokeNow) writes[`${base}/revokedAt`] = options.now;
    report.agentKeys.push({
      keyId,
      name: typeof key.name === "string" ? key.name : keyId,
      scopesBefore: before,
      scopesAfter: after,
      revokedNow: revokeNow,
    });
  }

  report.writes = Object.keys(writes).length;
  report.changed = report.writes > 0;
  report.message = report.changed
    ? ""
    : "Nothing to change: the database is already in the single-owner shape.";
  return { writes, report };
}

/** The owner's account, as the migration needs it. The Admin SDK's Auth satisfies this. */
export type OwnerAuth = {
  getUserByEmail(email: string): Promise<{ uid: string; customClaims?: Record<string, unknown> }>;
  setCustomUserClaims(uid: string, claims: object): Promise<void>;
  revokeRefreshTokens(uid: string): Promise<void>;
};

/** The database, as the migration needs it. The Admin SDK's Database and the in-memory fake both satisfy this. */
export type MigrationIO = {
  db: {
    ref(path?: string): {
      get(): Promise<{ val(): unknown }>;
      update(values: Record<string, unknown>): Promise<unknown>;
    };
  };
  auth: OwnerAuth;
  /** Writes the backup. Must throw when the file already exists, so a backup is never overwritten. */
  writeBackup(path: string, text: string): Promise<void>;
};

export type RunOptions = {
  email: string;
  apply: boolean;
  now: number;
  planId?: string;
  raceId?: string;
  /** Required with `apply`: the backup is written before anything changes. */
  backupPath?: string;
};

export type MigrationRun = {
  mode: "dry-run" | "apply";
  email: string;
  owner: string;
  /** Whether the owner claim was already set, and whether it was set (apply) or would be (dry run). */
  ownerClaim: "already set" | "would set" | "set";
  backup?: string;
  report: MigrationReport;
  applied?: { writes: number };
  /** Read back after the update. A clean run leaves nothing to write. */
  verification?: { writesLeft: number };
};

async function readRoot(db: MigrationIO["db"]): Promise<Node> {
  return ((await db.ref().get()).val() ?? {}) as Node;
}

/**
 * Runs the migration. A dry run reads and plans only. An apply writes the backup, sets the owner claim and revokes the
 * owner's refresh tokens (once), makes the one update, and then reads back to check it.
 */
export async function runSingleOwnerMigration(io: MigrationIO, options: RunOptions): Promise<MigrationRun> {
  if (options.apply && options.backupPath === undefined) {
    throw new Error("--apply needs --backup <file>. The backup is written before anything changes.");
  }
  const owner = await io.auth.getUserByEmail(options.email).catch((error: { code?: string }) => {
    if (error.code === "auth/user-not-found") {
      throw new Error(`No Firebase Auth account for ${options.email}. Sign in to the app once with that Google account, then run this again.`);
    }
    throw error;
  });
  const claimed = owner.customClaims?.owner === true;
  const planOptions: MigrationOptions = { ownerUid: owner.uid, now: options.now, planId: options.planId, raceId: options.raceId };

  const before = await readRoot(io.db);
  const planned = planSingleOwnerMigration(before, planOptions);
  const run: MigrationRun = {
    mode: options.apply ? "apply" : "dry-run",
    email: options.email,
    owner: owner.uid,
    ownerClaim: claimed ? "already set" : options.apply ? "set" : "would set",
    report: planned.report,
  };
  if (!options.apply) return run;

  const backupPath = options.backupPath as string;
  await io.writeBackup(backupPath, JSON.stringify(before, null, 2));
  if (!claimed) {
    await io.auth.setCustomUserClaims(owner.uid, { owner: true });
    await io.auth.revokeRefreshTokens(owner.uid);
  }
  const count = Object.keys(planned.writes).length;
  if (count > 0) await io.db.ref().update(planned.writes);

  const after = await readRoot(io.db);
  const check = planSingleOwnerMigration(after, planOptions);
  return {
    ...run,
    backup: backupPath,
    applied: { writes: count },
    verification: { writesLeft: Object.keys(check.writes).length },
  };
}

const USAGE =
  "Usage: migrate-single-owner -- --email <owner email> [--plan <planId>] [--race <eventId>] [--apply --backup <file>]";

/** Reads the command line. Refuses an apply without a backup, and a backup without an apply. */
export function parseMigrationArgs(argv: readonly string[]): RunOptions {
  const args = argv.filter((arg) => arg !== "--");
  const parsed: { email?: string; planId?: string; raceId?: string; backupPath?: string; apply: boolean } = { apply: false };
  for (let index = 0; index < args.length; index++) {
    const flag = args[index];
    const value = (): string => {
      const next = args[index + 1];
      if (next === undefined || next.startsWith("--")) throw new Error(`${flag} needs a value. ${USAGE}`);
      index += 1;
      return next;
    };
    switch (flag) {
      case "--email":
        parsed.email = value();
        break;
      case "--plan":
        parsed.planId = value();
        break;
      case "--race":
        parsed.raceId = value();
        break;
      case "--backup":
        parsed.backupPath = value();
        break;
      case "--apply":
        parsed.apply = true;
        break;
      default:
        throw new Error(`Unknown argument ${flag}. ${USAGE}`);
    }
  }
  if (!parsed.email) throw new Error(`--email is required. ${USAGE}`);
  if (parsed.apply && !parsed.backupPath) throw new Error("--apply needs --backup <file>. The backup is written before anything changes.");
  if (!parsed.apply && parsed.backupPath) throw new Error("--backup is only used with --apply.");
  return { ...parsed, email: parsed.email, now: Date.now() };
}

async function main(): Promise<void> {
  let options: RunOptions;
  try {
    options = parseMigrationArgs(process.argv.slice(2));
  } catch (error) {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
    return;
  }
  // The Admin SDK is loaded here, not at import, so the tests load only the planner.
  const { adminApp, adminAuth, adminDb } = await import("../src/lib/admin");
  const projectId = process.env.GCLOUD_PROJECT ?? process.env.FIREBASE_PROJECT_ID ?? "miles-still";
  const databaseURL = process.env.FIREBASE_DATABASE_URL ?? `https://${projectId}-default-rtdb.firebaseio.com`;
  adminApp({ projectId, databaseURL });
  const io: MigrationIO = {
    db: adminDb(),
    auth: adminAuth(),
    writeBackup: async (path, text) => {
      await writeFile(path, text, { flag: "wx" }).catch((error: { code?: string }) => {
        if (error.code === "EEXIST") throw new Error(`The backup file already exists: ${path}. Choose a new name.`);
        throw error;
      });
    },
  };
  try {
    const run = await runSingleOwnerMigration(io, options);
    console.log(JSON.stringify(run, null, 2));
  } catch (error) {
    if (error instanceof MigrationRefused) {
      console.error(JSON.stringify({ refused: error.message, candidates: error.candidates }, null, 2));
    } else {
      console.error(error instanceof Error ? error.message : error);
    }
    process.exitCode = 1;
  }
}

if (process.argv[1] !== undefined && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  // The Admin SDK keeps the process open, so the command exits once the report is printed.
  void main().finally(() => process.exit(process.exitCode ?? 0));
}
